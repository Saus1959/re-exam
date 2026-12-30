import type { Request } from "express";
import type mongoose from "mongoose";
import {
  AuditLog,
  type AuditAction,
  type AuditTargetType,
} from "../models/AuditLog.ts";
import { logger } from "./logger.ts";
import { getRequestUser, type AuthUser } from "../middleware/requireRole.ts";

export interface AuditLogInput {
  action: AuditAction;
  target: {
    type: AuditTargetType;
    id: mongoose.Types.ObjectId | string;
    label?: string;
  };
  meta?: Record<string, unknown>;
  actor?: AuthUser;
}

function getRequestId(req: Request): string {
  const reqId = (req as Request & { id?: unknown }).id;
  if (typeof reqId === "string" || typeof reqId === "number") {
    return String(reqId);
  }
  return req.header("x-request-id") ?? "";
}

export async function writeAuditLog(
  req: Request,
  input: AuditLogInput,
): Promise<void> {
  const actor = input.actor ?? getRequestUser(req);
  const reqLog = (req as Request & { log?: typeof logger }).log ?? logger;

  if (!actor) {
    reqLog.warn(
      { action: input.action, target: input.target },
      "Skipped audit log: missing actor",
    );
    return;
  }

  try {
    await AuditLog.create({
      actor: {
        userId: actor.id,
        role: actor.role,
        name: actor.name,
        email: actor.email,
      },
      action: input.action,
      target: {
        type: input.target.type,
        id: input.target.id,
        label: input.target.label ?? "",
      },
      meta: input.meta ?? {},
      requestId: getRequestId(req),
    });
  } catch (err) {
    reqLog.error(
      { err, action: input.action, target: input.target },
      "Failed to write audit log",
    );
  }
}
