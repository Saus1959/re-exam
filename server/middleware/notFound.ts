import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/AppError.ts";

export const notFoundHandler = (
  _req: Request,
  _res: Response,
  next: NextFunction,
) => {
  next(new AppError(404, "ROUTE_NOT_FOUND", "Route not found"));
};
