import mongoose from "mongoose";
import { z } from "zod";
import { Agent } from "../models/agent.model.js";
import { Tool } from "../models/tool.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseOrThrow } from "../utils/parseOrThrow.js";

const agentFields = z.object({
  name: z.string().min(2),
  instructions: z.string().min(10),
  allowedTools: z.array(z.string()),
  isActive: z.boolean().optional(),
});

const createAgentSchema = agentFields.extend({
  allowedTools: z.array(z.string()).default([]),
});

const updateAgentSchema = agentFields.partial();

const checkId = (id: string | string[]) => {
  const value = Array.isArray(id) ? id[0] : id;
  if (!value || !mongoose.isValidObjectId(value)) throw new ApiError(400, "Invalid id");
  return value;
};

const checkToolsExist = async (ids: string[]) => {
  ids.forEach(checkId);
  const found = await Tool.countDocuments({ _id: { $in: ids } });
  if (found !== new Set(ids).size) throw new ApiError(400, "One or more tools do not exist");
};

export const createAgent = asyncHandler(async (req, res) => {
  const data = parseOrThrow(createAgentSchema, req.body);
  await checkToolsExist(data.allowedTools);
  const agent = await Agent.create({ ...data, owner: req.user!._id });
  res.status(201).json(new ApiResponse(201, agent, "Agent created"));
});

export const getAgents = asyncHandler(async (_req, res) => {
  const agents = await Agent.find().populate("allowedTools", "name riskLevel").sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, agents, "Agents fetched"));
});

export const getAgentById = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const agent = await Agent.findById(id).populate("allowedTools", "name riskLevel");
  if (!agent) throw new ApiError(404, "Agent not found");
  res.status(200).json(new ApiResponse(200, agent, "Agent fetched"));
});

export const updateAgent = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const data = parseOrThrow(updateAgentSchema, req.body);
  if (data.allowedTools) await checkToolsExist(data.allowedTools);
  const agent = await Agent.findByIdAndUpdate(id, data, { returnDocument: "after" });
  if (!agent) throw new ApiError(404, "Agent not found");
  res.status(200).json(new ApiResponse(200, agent, "Agent updated"));
});

export const deleteAgent = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const agent = await Agent.findByIdAndDelete(id);
  if (!agent) throw new ApiError(404, "Agent not found");
  res.status(200).json(new ApiResponse(200, {}, "Agent deleted"));
});