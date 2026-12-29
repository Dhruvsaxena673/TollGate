import { HydratedDocument, Types } from "mongoose";
import { Run, IRun } from "../models/run.model.js";
import { Agent } from "../models/agent.model.js";
import { Tool, ITool } from "../models/tool.model.js";
import { Policy } from "../models/policy.model.js";
import { evaluateToolCall } from "./gate.service.js";
import { logEvent } from "./audit.service.js";
import { getLLM } from "./llm/index.js";
import { LLMToolCall, PendingState, ToolResult } from "./llm/types.js";
import { toolRegistry, toJsonSchema } from "../tools/registry.js";
import { ApiError } from "../utils/ApiError.js";
import { Approval } from "../models/approval.model.js";
import { hashPayload } from "../utils/hash.js";

type RunDoc = HydratedDocument<IRun>;
type ToolDoc = HydratedDocument<ITool>;

interface NeedsApproval {
  needsApproval: true;
  args: Record<string, unknown>;
  reason: string;
  policyName?: string;
}

const RULES =
  "\n\nUse only the provided tools. If a tool call is denied, do not retry it: explain the situation to the user instead.";

export const startRun = async (
  agentId: string,
  task: string,
  userId: Types.ObjectId,
  maxToolCalls?: number
) => {
  const agent = await Agent.findById(agentId);
  if (!agent) throw new ApiError(404, "Agent not found");
  if (!agent.isActive) throw new ApiError(400, "Agent is not active");

  const run = await Run.create({
    agent: agent._id,
    task,
    startedBy: userId,
    history: getLLM().initHistory(task),
    ...(maxToolCalls && { maxToolCalls }),
  });
  await logEvent(run._id, "run_started", { task, agent: agent.name });

  // run in the background; the HTTP request returns immediately
  void driveRun(run._id.toString()).catch((e) => console.error("driveRun crashed:", e));
  return run;
};

const failRun = async (run: RunDoc, message: string) => {
  run.status = "failed";
  run.pending = null;
  run.markModified("pending");
  await run.save();
  await logEvent(run._id, "run_failed", { error: message });
};

export const executeTool = async (
  run: RunDoc,
  name: string,
  args: Record<string, unknown>
): Promise<ToolResult> => {
  try {
    const result = await toolRegistry[name].execute(args);
    await logEvent(run._id, "tool_result", { tool: name, result });
    return { name, response: { result } };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Tool failed";
    await logEvent(run._id, "tool_result", { tool: name, error: message });
    return { name, response: { error: message } };
  }
};

// called after a tool call is finished (also used later by approvals)
export const completePendingCall = async (run: RunDoc, result: ToolResult) => {
  const pending = run.pending as PendingState;
  pending.calls.shift();
  pending.results.push(result);
  if (pending.calls.length === 0) {
    getLLM().addToolResults(run.history, pending.results);
    run.pending = null;
    run.markModified("history");
  }
  run.markModified("pending");
  await run.save();
};

const handleCall = async (
  run: RunDoc,
  call: LLMToolCall,
  tools: ToolDoc[]
): Promise<ToolResult | NeedsApproval> => {
  const toolDoc = tools.find((t) => t.name === call.name);
  const def = toolRegistry[call.name];

  if (!toolDoc || !def) {
    const reason = "Tool not available to this agent";
    await logEvent(run._id, "gate_decision", { tool: call.name, decision: "deny", reason });
    return { name: call.name, response: { error: reason } };
  }

  // 1. validate arguments before any policy runs
  const parsed = def.inputSchema.safeParse(call.args);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    await logEvent(run._id, "gate_decision", {
      tool: call.name, decision: "deny", reason: `Invalid arguments: ${msg}`,
    });
    return { name: call.name, response: { error: `Invalid arguments: ${msg}` } };
  }
  const args = parsed.data as Record<string, unknown>;

  // 2. the gate decides
  const policies = await Policy.find({ tool: toolDoc._id, isActive: true });
  const gate = evaluateToolCall(toolDoc, args, policies);
  await logEvent(run._id, "gate_decision", { tool: call.name, args, ...gate });

  if (gate.decision === "deny") {
    return { name: call.name, response: { error: `Denied by Tollgate: ${gate.reason}` } };
  }
  if (gate.decision === "needs_approval") 
    return {
    needsApproval: true,
    args,
    reason: gate.reason,
    policyName: gate.policyName,
  };
  return executeTool(run, call.name, args);
};

const processPending = async (run: RunDoc, tools: ToolDoc[]): Promise<"paused" | "done"> => {
  const pending = run.pending as PendingState;
  while (pending.calls.length > 0) {
    if (run.toolCallCount >= run.maxToolCalls) throw new Error("Tool-call budget exceeded");
    const call = pending.calls[0];
    run.toolCallCount += 1;
    await logEvent(run._id, "tool_requested", { tool: call.name, args: call.args });

    const outcome = await handleCall(run, call, tools);
      if ("needsApproval" in outcome) {
        const ttlMs = Number(process.env.APPROVAL_TTL_MINUTES || 30) * 60_000;
        const approval = await Approval.create({
          run: run._id,
          tool: call.name,
          args: outcome.args,
          payloadHash: hashPayload(call.name, outcome.args),
          reason: outcome.reason,
          policyName: outcome.policyName,
          expiresAt: new Date(Date.now() + ttlMs),
        });
        await logEvent(run._id, "approval_created", {
          approvalId: approval._id,
          tool: call.name,
          args: outcome.args,
          reason: outcome.reason,
          expiresAt: approval.expiresAt,
        });
        run.status = "waiting_approval"; // call stays at pending.calls[0]
        await run.save();
        return "paused";
    }
    await completePendingCall(run, outcome);
  }
  return "done";
};

export const driveRun = async (runId: string) => {
  const run = await Run.findById(runId);
  if (!run || run.status !== "running") return;

  try {
    const agent = await Agent.findById(run.agent);
    if (!agent) throw new Error("Agent no longer exists");
    const tools = await Tool.find({ _id: { $in: agent.allowedTools } });

    const declarations = tools
      .filter((t) => t.isEnabled && toolRegistry[t.name])
      .map((t) => ({
        name: t.name,
        description: t.description,
        parametersJsonSchema: toJsonSchema(toolRegistry[t.name].inputSchema),
      }));

    const llm = getLLM();
    while (run.status === "running") {
      if (!run.pending) {
        const turn = await llm.generate({
          systemInstruction: agent.instructions + RULES,
          history: run.history,
          tools: declarations,
        });
        llm.addModelTurn(run.history, turn);
        run.markModified("history");
        if (turn.text) await logEvent(run._id, "llm_message", { text: turn.text });

        if (turn.toolCalls.length === 0) {
          run.status = "completed";
          run.finalAnswer = turn.text;
          await run.save();
          await logEvent(run._id, "run_completed", { finalAnswer: turn.text });
          return;
        }
        run.pending = { calls: turn.toolCalls, results: [] };
        run.markModified("pending");
        await run.save();
      }
      await processPending(run, tools); // may set status to waiting_approval
    }
  } catch (err) {
    await failRun(run, err instanceof Error ? err.message : "Unknown error");
  }
};