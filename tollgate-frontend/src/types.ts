export interface User {
  _id: string;
  fullName: string;
  email: string;
  role: "admin" | "reviewer";
}

export type RiskLevel = "low" | "medium" | "high" | "blocked";
export type Decision = "allow" | "deny" | "needs_approval";
export type Operator = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains";
export type RunStatus = "running" | "waiting_approval" | "completed" | "failed";

export interface Tool {
  _id: string;
  name: string;
  description: string;
  riskLevel: RiskLevel;
  isEnabled: boolean;
}
export type ToolRef = Pick<Tool, "_id" | "name" | "riskLevel">;

export interface Agent {
  _id: string;
  name: string;
  instructions: string;
  allowedTools: ToolRef[];
  isActive: boolean;
}

export interface Condition {
  field: string;
  operator: Operator;
  value: string | number | boolean;
}
export interface Policy {
  _id: string;
  name: string;
  tool: ToolRef;
  conditions: Condition[];
  decision: Decision;
  priority: number;
  isActive: boolean;
}

export interface Run {
  _id: string;
  agent: { _id: string; name: string };
  task: string;
  status: RunStatus;
  toolCallCount: number;
  maxToolCalls: number;
  finalAnswer?: string;
  createdAt: string;
}