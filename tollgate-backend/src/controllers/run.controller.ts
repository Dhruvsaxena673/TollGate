import mongoose from "mongoose";
import { z } from "zod";
import { Run } from "../models/run.model.js";
import { Event } from "../models/event.model.js";
import { startRun } from "../services/runEngine.service.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseOrThrow } from "../utils/parseOrThrow.js";
import { startSSE } from "../utils/sse.js";
import { bus, BusEvent } from "../services/eventBus.js";

const createRunSchema = z.object({
  agentId: z.string(),
  task: z.string().min(3),
  maxToolCalls: z.number().int().min(1).max(25).optional(),
});

export const createRun = asyncHandler(async (req, res) => {
  const { agentId, task, maxToolCalls } = parseOrThrow(createRunSchema, req.body);
  if (!mongoose.isValidObjectId(agentId)) throw new ApiError(400, "Invalid agent id");
  const run = await startRun(agentId, task, req.user!._id, maxToolCalls);
  res.status(202).json(new ApiResponse(202, { _id: run._id, status: run.status }, "Run started"));
});

export const getRuns = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const filter: Record<string, unknown> = {};
  if (typeof req.query.status === "string") filter.status = req.query.status;
  if (typeof req.query.agent === "string" && mongoose.isValidObjectId(req.query.agent)) {
    filter.agent = req.query.agent;
  }
  const [runs, total] = await Promise.all([
    Run.find(filter).select("-history -pending").populate("agent", "name").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Run.countDocuments(filter),
  ]);
  res.status(200).json(new ApiResponse(200, { runs, total, page, pages: Math.ceil(total / limit) }, "Runs fetched"));
});

export const getRunById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid id");
  const run = await Run.findById(req.params.id).select("-history").populate("agent", "name");
  if (!run) throw new ApiError(404, "Run not found");
  const events = await Event.find({ run: run._id }).sort({ createdAt: 1 });
  res.status(200).json(new ApiResponse(200, { run, events }, "Run fetched"));
});

export const streamRun = asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid id");
  if (!(await Run.exists({ _id: id }))) throw new ApiError(404, "Run not found");

  startSSE(req, res, (send) => {
    const handler = (e: BusEvent) => {
      if (String(e.run) === id) send(e);
    };
    bus.on("event", handler);
    return () => bus.off("event", handler);
  });
});