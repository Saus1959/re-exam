import { rateLimit } from "express-rate-limit";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/AppError.ts";

function handleLimitReached(_req: Request, _res: Response, next: NextFunction) {
  next(
    new AppError(
      429,
      "TOO_MANY_REQUESTS",
      "Too many requests, please try again later",
    ),
  );
}

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: handleLimitReached,
});

export const emailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: handleLimitReached,
});
