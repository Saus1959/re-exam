import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/AppError.ts";

type NormalizedError = {
  statusCode: number;
  code: string;
  message: string;
  details: unknown;
};

type ErrorLike = {
  name?: string;
  status?: number;
  type?: string;
  code?: number;
  path?: string;
  keyPattern?: Record<string, unknown>;
  errors?: Record<string, { message?: string }>;
};

export const normalizedError = (err: unknown): NormalizedError => {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    };
  }

  const e = (typeof err === "object" && err !== null ? err : {}) as ErrorLike;

  if (err instanceof SyntaxError && e.type === "entity.parsed.failed") {
    return {
      statusCode: 400,
      code: "INVALID_JSON",
      message: "Invalid JSON payload",
      details: null,
    };
  }

  if (e.type === "entity.too.large") {
    return {
      statusCode: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "Request payload exceeds limit",
      details: null,
    };
  }

  if (e.type === "CastError") {
    return {
      statusCode: 400,
      code: "INVALID_ID",
      message: "Invalid identifier format",
      details: e.path ? { field: e.path } : null,
    };
  }

  if (e.code === 11000) {
    const fields = e.keyPattern ? Object.keys(e.keyPattern) : undefined;
    return {
      statusCode: 409,
      code: "DUPLICATE_ENTRY",
      message: "Resource already exists",
      details: fields?.length ? { fields } : null,
    };
  }

  if (e.name === "ValidationError" && e.errors) {
    const details = Object.entries(e.errors).map(([field, item]) => ({
      field,
      issue: item?.message ?? "Invalid value",
    }));
    return {
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details,
    };
  }

  return {
    statusCode: 500,
    code: "INTERNAL_ERROR",
    message: "Internal server error",
    details: null,
  };
};

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  const normalized = normalizedError(err);
  const requestId = typeof req.id === "string" ? req.id : null;

  if (normalized.statusCode >= 500) {
    req.log.error(
      { err, code: normalized.code, statusCode: normalized.statusCode },
      normalized.message,
    );
  } else {
    req.log.warn(
      { code: normalized.code, statusCode: normalized.statusCode },
      normalized.message,
    );
  }

  res.status(normalized.statusCode).json({
    error: {
      code: normalized.code,
      message: normalized.message,
      details: normalized.details,
      requestId,
    },
  });
};
