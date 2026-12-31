import mongoose from "mongoose";
import { z } from "zod";
import { Approval } from "../models/approval.model.js";
import { resolveApproval } from "../services/approval.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseOrThrow } from "../utils/parseOrThrow.js";
import { startSSE } from "../utils/sse.js";
import { bus, BusEvent } from "../services/eventBus.js";

const noteSchema = z.object({ note: z.string().max(300).optional() });

export const getApprovals = asyncHandler(async (req, res) => {
  const filter: Record<string, unknown> = {};
  if (typeof req.query.status === "string") filter.status = req.query.status;
  const approvals = await Approval.find(filter)
    .populate("run", "task status")
    .sort({ createdAt: -1 })
    .limit(100);
  res.status(200).json(new ApiResponse(200, approvals, "Approvals fetched"));
});

const makeResolver = (action: "approved" | "rejected") =>
  asyncHandler(async (req, res) => {
    const id = req.params.id;
    if (typeof id !== "string" || !mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid id");
    const { note } = parseOrThrow(noteSchema, req.body ?? {});
    const approval = await resolveApproval(id, req.user!._id, action, note);
    res.status(200).json(new ApiResponse(200, approval, `Approval ${action}`));
  });

export const approve = makeResolver("approved");
export const reject = makeResolver("rejected");

export const streamApprovals = asyncHandler(async (req, res) => {
  startSSE(req, res, (send) => {
    const handler = (e: BusEvent) => {
      if (e.type === "approval_created" || e.type === "approval_resolved") send(e);
    };
    bus.on("event", handler);
    return () => bus.off("event", handler);
  });
});