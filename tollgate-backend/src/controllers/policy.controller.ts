import mongoose from "mongoose";
import { z } from "zod";
import { Policy, OPERATORS, DECISIONS } from "../models/policy.model.js";
import { Tool } from "../models/tool.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { parseOrThrow } from "../utils/parseOrThrow.js";

const policyFields = z.object({
  name: z.string().min(2),
  tool: z.string(),
  conditions: z.array(
    z.object({
      field: z.string().min(1),
      operator: z.enum(OPERATORS),
      value: z.union([z.string(), z.number(), z.boolean()]),
    })
  ),
  decision: z.enum(DECISIONS),
  priority: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

const createPolicySchema = policyFields.extend({
  conditions: policyFields.shape.conditions.default([]),
});

const updatePolicySchema = policyFields.partial();

const checkId = (id: string | string[]): string => {
  if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
    throw new ApiError(400, "Invalid id");
  }
  return id;
};
const checkToolExists = async (id: string) => {
  checkId(id);
  if (!(await Tool.exists({ _id: id }))) throw new ApiError(400, "Tool does not exist");
};

export const createPolicy = asyncHandler(async (req, res) => {
  const data = parseOrThrow(createPolicySchema, req.body);
  await checkToolExists(data.tool);
  const policy = await Policy.create(data);
  res.status(201).json(new ApiResponse(201, policy, "Policy created"));
});

export const getPolicies = asyncHandler(async (_req, res) => {
  const policies = await Policy.find().populate("tool", "name riskLevel").sort({ priority: 1 });
  res.status(200).json(new ApiResponse(200, policies, "Policies fetched"));
});

export const updatePolicy = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const data = parseOrThrow(updatePolicySchema, req.body);
  if (data.tool) await checkToolExists(data.tool);
  const policy = await Policy.findByIdAndUpdate(id, data, { returnDocument: "after" });
  if (!policy) throw new ApiError(404, "Policy not found");
  res.status(200).json(new ApiResponse(200, policy, "Policy updated"));
});

export const deletePolicy = asyncHandler(async (req, res) => {
  const id = checkId(req.params.id);
  const policy = await Policy.findByIdAndDelete(id);
  if (!policy) throw new ApiError(404, "Policy not found");
  res.status(200).json(new ApiResponse(200, {}, "Policy deleted"));
});