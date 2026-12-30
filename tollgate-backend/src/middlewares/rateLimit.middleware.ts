import rateLimit from "express-rate-limit";

const make = (windowMs: number, limit: number, message: string) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message, errors: [] },
  });

export const apiLimiter = make(15 * 60 * 1000, 300, "Too many requests, slow down");
export const authLimiter = make(15 * 60 * 1000, 20, "Too many attempts, try again later");
export const runLimiter = make(60 * 1000, 10, "Too many runs started, wait a minute"); // protects your LLM quota