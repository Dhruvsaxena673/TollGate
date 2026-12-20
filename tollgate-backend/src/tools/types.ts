import { z } from "zod";
import { ITool } from "../models/tool.model.js";

export interface ToolDefinition {
  name: string;
  description: string;
  defaultRisk: ITool["riskLevel"];
  inputSchema: z.ZodType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  execute: (args: any) => Promise<unknown>;
}

// helper: keeps `args` fully typed inside each tool, erases the type for the registry
export const defineTool = <T extends z.ZodType>(def: {
  name: string;
  description: string;
  defaultRisk: ITool["riskLevel"];
  inputSchema: T;
  execute: (args: z.infer<T>) => Promise<unknown>;
}): ToolDefinition => def as ToolDefinition;