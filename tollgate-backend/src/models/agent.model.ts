import { Schema, model, Types } from "mongoose";

export interface IAgent {
  name: string;
  instructions: string;
  allowedTools: Types.ObjectId[];
  isActive: boolean;
  owner: Types.ObjectId;
}

const agentSchema = new Schema<IAgent>(
  {
    name: { type: String, required: true, trim: true },
    instructions: { type: String, required: true },
    allowedTools: [{ type: Schema.Types.ObjectId, ref: "Tool" }],
    isActive: { type: Boolean, default: true },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const Agent = model<IAgent>("Agent", agentSchema);