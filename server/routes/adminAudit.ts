import { Router } from "express";
import mongoose from "mongoose";
import { AppError } from "../lib/AppError.ts";
import { requireRole } from "../middleware/requireRole.ts";
import {
  AUDIT_ACTIONS,
  AUDIT_TARGET_TYPES,
  AuditLog,
  type AuditAction,
  type AuditTargetType,
} from "../models/AuditLog.ts";

export const adminAuditRouter = Router();

function getQueryString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

adminAuditRouter.get(
  "/admin/audit-logs",
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const filter: Record<string, unknown> = {};

      const actorId = getQueryString(req.query.actorId);
      if (actorId) {
        if (!mongoose.isValidObjectId(actorId)) {
          return next(new AppError(400, "INVALID_ID", "Invalid actorId"));
        }
        filter["actor.userId"] = actorId;
      }

      const targetType = getQueryString(req.query.targetType);
      if (targetType) {
        if (!AUDIT_TARGET_TYPES.includes(targetType as AuditTargetType)) {
          return next(
            new AppError(400, "VALIDATION_ERROR", "Invalid targetType"),
          );
        }
        filter["target.type"] = targetType;
      }

      const targetId = getQueryString(req.query.targetId);
      if (targetId) {
        if (!mongoose.isValidObjectId(targetId)) {
          return next(new AppError(400, "INVALID_ID", "Invalid targetId"));
        }
        filter["target.id"] = targetId;
      }

      const action = getQueryString(req.query.action);
      if (action) {
        if (!AUDIT_ACTIONS.includes(action as AuditAction)) {
          return next(new AppError(400, "VALIDATION_ERROR", "Invalid action"));
        }
        filter.action = action;
      }

      const from = getQueryString(req.query.from);
      const to = getQueryString(req.query.to);
      if (from || to) {
        const range: Record<string, Date> = {};
        if (from) {
          const fromDate = new Date(from);
          if (Number.isNaN(fromDate.getTime())) {
            return next(
              new AppError(400, "VALIDATION_ERROR", "Invalid from date"),
            );
          }
          range.$gte = fromDate;
        }
        if (to) {
          const toDate = new Date(to);
          if (Number.isNaN(toDate.getTime())) {
            return next(
              new AppError(400, "VALIDATION_ERROR", "Invalid to date"),
            );
          }
          if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
            toDate.setUTCHours(23, 59, 59, 999);
          }
          range.$lte = toDate;
        }
        filter.createdAt = range;
      }

      const parsedPage = Number.parseInt(
        getQueryString(req.query.page) ?? "1",
        10,
      );
      const parsedLimit = Number.parseInt(
        getQueryString(req.query.limit) ?? "25",
        10,
      );
      const page =
        Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
      const limit =
        Number.isInteger(parsedLimit) && parsedLimit >= 1
          ? Math.min(parsedLimit, 100)
          : 25;
      const skip = (page - 1) * limit;

      const [items, total] = await Promise.all([
        AuditLog.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        AuditLog.countDocuments(filter),
      ]);

      res.json({
        items,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    } catch (err) {
      next(err);
    }
  },
);
