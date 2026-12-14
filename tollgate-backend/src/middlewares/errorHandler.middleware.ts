import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError.js";

const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  let statusCode = 500;
  let message = err.message || "Internal Server Error";
  let errors: unknown[] = [];

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    errors = err.errors;
  } 

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    errors,
  });
};

export { errorHandler };