import { Schema, model, Types } from "mongoose";

export const OPERATORS = ["eq", "neq", "gt", "gte", "lt", "lte", "contains"] as const;
export const DECISIONS = ["allow", "deny", "needs_approval"] as const;

export interface ICondition {
  field: string; // name of a tool argument, e.g. "amount"
  operator: (typeof OPERATORS)[number];
  value: unknown;
}

export interface IPolicy {
  name: string;
  tool: Types.ObjectId;
  conditions: ICondition[]; // empty = matches every call to this tool
  decision: (typeof DECISIONS)[number];
  priority: number; // lower number is checked first
  isActive: boolean;
}

const conditionSchema = new Schema<ICondition>(
  {
    field: { type: String, required: true },
    operator: { type: String, enum: OPERATORS, required: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { _id: false }
);

const policySchema = new Schema<IPolicy>(
  {
    name: { type: String, required: true, trim: true },
    tool: { type: Schema.Types.ObjectId, ref: "Tool", required: true },
    conditions: [conditionSchema],
    decision: { type: String, enum: DECISIONS, required: true },
    priority: { type: Number, default: 100 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Policy = model<IPolicy>("Policy", policySchema);