import { ICondition, IPolicy } from "../models/policy.model.js";
import { ITool } from "../models/tool.model.js";

export type Decision = "allow" | "deny" | "needs_approval";

export interface GateResult {
  decision: Decision;
  reason: string;
  policyName?: string;
}

type ToolLike = Pick<ITool, "name" | "riskLevel" | "isEnabled">;
type PolicyLike = Pick<IPolicy, "name" | "conditions" | "decision" | "priority">;

const STRENGTH: Record<Decision, number> = { allow: 0, needs_approval: 1, deny: 2 };

export const conditionMatches = (c: ICondition, args: Record<string, unknown>): boolean => {
  const actual = args[c.field];
  if (actual === undefined) return false; // missing field never matches

  const bothNumbers = typeof actual === "number" && typeof c.value === "number";
  switch (c.operator) {
    case "eq":  return actual === c.value;
    case "neq": return actual !== c.value;
    case "gt":  return bothNumbers && (actual as number) > (c.value as number);
    case "gte": return bothNumbers && (actual as number) >= (c.value as number);
    case "lt":  return bothNumbers && (actual as number) < (c.value as number);
    case "lte": return bothNumbers && (actual as number) <= (c.value as number);
    case "contains":
      return (
        typeof actual === "string" &&
        typeof c.value === "string" &&
        actual.toLowerCase().includes(c.value.toLowerCase())
      );
    default:
      return false;
  }
};

export const evaluateToolCall = (
  tool: ToolLike,
  args: Record<string, unknown>,
  policies: PolicyLike[] // already filtered to this tool and to active ones
): GateResult => {
  if (!tool.isEnabled) return { decision: "deny", reason: "Tool is disabled" };
  if (tool.riskLevel === "blocked") return { decision: "deny", reason: "Tool is in the blocked tier" };

  const matched = policies.filter((p) => p.conditions.every((c) => conditionMatches(c, args)));

  if (matched.length > 0) {
    matched.sort(
      (a, b) => STRENGTH[b.decision] - STRENGTH[a.decision] || a.priority - b.priority
    );
    const winner = matched[0];
    return {
      decision: winner.decision,
      reason: `Matched policy "${winner.name}"`,
      policyName: winner.name,
    };
  }

  if (tool.riskLevel === "high") {
    return { decision: "needs_approval", reason: "No policy matched; high-risk tools need approval by default" };
  }
  return { decision: "allow", reason: "No policy matched; allowed by default for low/medium risk" };
};