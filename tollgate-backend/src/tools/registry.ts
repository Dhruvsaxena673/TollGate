import { z } from "zod";
import { builtinTools } from "./builtin.js";
import { ToolDefinition } from "./types.js";

export const toolRegistry: Record<string, ToolDefinition> = Object.fromEntries(
  builtinTools.map((t) => [t.name, t])
);

// turns a Zod schema into the JSON schema format the LLM understands
export const toJsonSchema = (schema: z.ZodType): Record<string, unknown> => {
  const { $schema, additionalProperties, ...rest } = z.toJSONSchema(schema) as Record<string, unknown>;
  return rest;
};