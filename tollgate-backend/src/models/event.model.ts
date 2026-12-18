import { Schema, model, Types } from "mongoose";

export const EVENT_TYPES = [
  "run_started", "llm_message", "tool_requested", "gate_decision",
  "approval_created", "approval_resolved", "tool_result", "run_completed", "run_failed",
] as const;

export interface IEvent {
  run: Types.ObjectId;
  type: (typeof EVENT_TYPES)[number];
  payload: Record<string, unknown>;
}

const eventSchema = new Schema<IEvent>(
  {
    run: { type: Schema.Types.ObjectId, ref: "Run", required: true, index: true },
    type: { type: String, enum: EVENT_TYPES, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } } // no updatedAt: events never change
);

export const Event = model<IEvent>("Event", eventSchema);