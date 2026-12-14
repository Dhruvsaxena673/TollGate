import { z } from "zod";
import { ApiError } from "./ApiError.js";

export const parseOrThrow = <T>(schema: z.ZodType<T>, data: unknown): T => {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError(
      400,
      "Validation failed",
      result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`)
    );
  }
  return result.data;
};