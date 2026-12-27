import { Schema, model, Types } from "mongoose";
import { PendingState } from "../services/llm/types.js";

export const RUN_STATUS = ["running", "waiting_approval", "completed", "failed"] as const;

export interface IRun {
  agent: Types.ObjectId;
  task: string;
  status: (typeof RUN_STATUS)[number];
  startedBy: Types.ObjectId;
  toolCallCount: number;
  maxToolCalls: number; 
  finalAnswer?: string;
  history: unknown[];
  pending: PendingState | null;
}

const runSchema = new Schema<IRun>(
  {
    agent: { type: Schema.Types.ObjectId, ref: "Agent", required: true },
    task: { type: String, required: true },
    status: { type: String, enum: RUN_STATUS, default: "running" },
    startedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    toolCallCount: { type: Number, default: 0 },
    maxToolCalls: { type: Number, default: 10 },
    finalAnswer: { type: String },
    history: { type: [Schema.Types.Mixed], default: [] },
    pending: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

export const Run = model<IRun>("Run", runSchema);