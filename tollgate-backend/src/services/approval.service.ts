import { HydratedDocument, Types } from "mongoose";
import { Approval, IApproval } from "../models/approval.model.js";
import { Run } from "../models/run.model.js";
import { completePendingCall, driveRun, executeTool } from "./runEngine.service.js";
import { logEvent } from "./audit.service.js";
import { PendingState, ToolResult } from "./llm/types.js";
import { toolRegistry } from "../tools/registry.js";
import { hashPayload } from "../utils/hash.js";
import { ApiError } from "../utils/ApiError.js";

type Outcome = "approved" | "rejected" | "expired";

// applies the decision to the paused run, then wakes the run up again
export const settleApproval = async (
  approval: HydratedDocument<IApproval>,
  outcome: Outcome,
  note?: string
) => {
  const run = await Run.findById(approval.run);
  if (!run || run.status !== "waiting_approval" || !run.pending?.calls.length) {
    throw new ApiError(409, "Run is not waiting for this approval");
  }
  const call = (run.pending as PendingState).calls[0];

  await logEvent(run._id, "approval_resolved", {
    approvalId: approval._id,
    outcome,
    reviewer: approval.reviewedBy,
    note,
  });

  let result: ToolResult;
  if (outcome === "approved") {
    const parsed = toolRegistry[call.name]?.inputSchema.safeParse(call.args);
    if (parsed?.success && hashPayload(call.name, parsed.data) === approval.payloadHash) {
      result = await executeTool(run, call.name, parsed.data as Record<string, unknown>);
    } else {
      result = { name: call.name, response: { error: "Approval no longer matches this action" } };
    }
  } else {
    const why =
      outcome === "expired"
        ? "Approval request expired, so the action was not allowed"
        : `Rejected by reviewer${note ? `: ${note}` : ""}`;
    result = { name: call.name, response: { error: why } };
  }

  await completePendingCall(run, result);
  run.status = "running";
  await run.save();
  void driveRun(run._id.toString()).catch((e) => console.error("driveRun crashed:", e));
};

export const resolveApproval = async (
  id: string,
  reviewer: Types.ObjectId,
  action: "approved" | "rejected",
  note?: string
) => {
  // claim it atomically so two reviewers can't both resolve the same request
  const approval = await Approval.findOneAndUpdate(
    { _id: id, status: "pending", expiresAt: { $gt: new Date() } },
    { status: action, reviewedBy: reviewer, reviewedAt: new Date(), ...(note && { note }) },
    { returnDocument: "after" }
  );
  if (!approval) throw new ApiError(409, "Approval is not pending (already resolved or expired)");
  await settleApproval(approval, action, note);
  return approval;
};