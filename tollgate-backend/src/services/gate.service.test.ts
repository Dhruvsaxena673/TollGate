import test from "node:test";
import assert from "node:assert/strict";
import { evaluateToolCall } from "./gate.service.js";

const refund = { name: "issue_refund", riskLevel: "high" as const, isEnabled: true };
const bigRefund = {
  name: "Big refunds need approval", decision: "needs_approval" as const, priority: 10,
  conditions: [{ field: "amount", operator: "gt" as const, value: 5000 }],
};
const hardCap = {
  name: "Never above 50000", decision: "deny" as const, priority: 5,
  conditions: [{ field: "amount", operator: "gt" as const, value: 50000 }],
};

test("high-risk tool with no matching policy needs approval", () => {
  assert.equal(evaluateToolCall(refund, { amount: 100 }, []).decision, "needs_approval");
});
test("low-risk tool with no policy is allowed", () => {
  const search = { name: "search_orders", riskLevel: "low" as const, isEnabled: true };
  assert.equal(evaluateToolCall(search, { q: "abc" }, []).decision, "allow");
});
test("deny beats needs_approval when both match", () => {
  assert.equal(evaluateToolCall(refund, { amount: 60000 }, [bigRefund, hardCap]).decision, "deny");
});
test("blocked tier is always denied", () => {
  const bad = { name: "drop_database", riskLevel: "blocked" as const, isEnabled: true };
  assert.equal(evaluateToolCall(bad, {}, []).decision, "deny");
});
test("missing argument does not match a condition", () => {
  assert.equal(evaluateToolCall(refund, {}, [hardCap]).decision, "needs_approval");
});