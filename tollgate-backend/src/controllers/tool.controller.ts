import mongoose from "mongoose";
import { z } from "zod";
import { Tool, RISK_LEVELS } from "../models/tool.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseOrThrow } from "../utils/parseOrThrow.js";

const createToolSchema = z.object({
  name: z.string().min(2).regex(/^[a-z_]+$/, "lowercase letters and underscores only"),
  description: z.string().min(5),
  riskLevel: z.enum(RISK_LEVELS),
  isEnabled: z.boolean().optional(),
});
const updateToolSchema = createToolSchema.partial();

const checkId = (id: string | string[]): string => {
  if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid id");
  }
  return id;
};

export const createTool = asyncHandler(async (req, res) => {
  const data = parseOrThrow(createToolSchema, req.body);
  if (await Tool.findOne({ name: data.name })) throw new ApiError(409, "Tool name already exists");
  const tool = await Tool.create(data);
  res.status(201).json(new ApiResponse(201, tool, "Tool created"));
});

export const getTools = asyncHandler(async (_req, res) => {
  const tools = await Tool.find().sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, tools, "Tools fetched"));
});

export const updateTool = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const data = parseOrThrow(updateToolSchema, req.body);
  const tool = await Tool.findByIdAndUpdate(id, data, { returnDocument: "after" });
  if (!tool) throw new ApiError(404, "Tool not found");
  res.status(200).json(new ApiResponse(200, tool, "Tool updated"));
});

export const deleteTool = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const tool = await Tool.findByIdAndDelete(id);
  if (!tool) throw new ApiError(404, "Tool not found");
  res.status(200).json(new ApiResponse(200, {}, "Tool deleted"));
});