import { Schema, model, Types } from "mongoose";

export const APPROVAL_STATUS = ["pending", "approved", "rejected", "expired"] as const;

export interface IApproval {
  run: Types.ObjectId;
  tool: string;
  args: Record<string, unknown>;
  payloadHash: string;
  reason: string;
  policyName?: string;
  status: (typeof APPROVAL_STATUS)[number];
  expiresAt: Date;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  note?: string;
}

const approvalSchema = new Schema<IApproval>(
  {
    run: { type: Schema.Types.ObjectId, ref: "Run", required: true, index: true },
    tool: { type: String, required: true },
    args: { type: Schema.Types.Mixed, required: true },
    payloadHash: { type: String, required: true },
    reason: { type: String, required: true },
    policyName: { type: String },
    status: { type: String, enum: APPROVAL_STATUS, default: "pending" },
    expiresAt: { type: Date, required: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
    note: { type: String },
  },
  { timestamps: true }
);
approvalSchema.index({ status: 1, expiresAt: 1 });

export const Approval = model<IApproval>("Approval", approvalSchema);