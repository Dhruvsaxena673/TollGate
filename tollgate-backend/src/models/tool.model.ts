import { Schema, model } from "mongoose";

export const RISK_LEVELS = ["low", "medium", "high", "blocked"] as const;

export interface ITool {
  name: string;
  description: string;
  riskLevel: (typeof RISK_LEVELS)[number];
  isEnabled: boolean;
}

const toolSchema = new Schema<ITool>(
  {
    name: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    riskLevel: { type: String, enum: RISK_LEVELS, default: "low" },
    isEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Tool = model<ITool>("Tool", toolSchema);