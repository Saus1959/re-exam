import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/AppError.ts";
import { USER_ROLES, type UserRole } from "../lib/roles.ts";

export interface AuthUser {
  id: string;
  role: UserRole;
  name: string;
  email: string;
}

interface RawAuthUser {
  _id?: unknown;
  id?: unknown;
  role?: unknown;
  isAdmin?: unknown;
  name?: unknown;
  email?: unknown;
}

export function getRequestUser(req: Request): AuthUser | null {
  const raw = (req as Request & { user?: RawAuthUser }).user;
  if (!raw) return null;

  const rawId = raw._id ?? raw.id;
  if (!rawId) return null;

  const role: UserRole =
    typeof raw.role === "string" && USER_ROLES.includes(raw.role as UserRole)
      ? (raw.role as UserRole)
      : raw.isAdmin === true
        ? "admin"
        : "user";

  return {
    id: String(rawId),
    role,
    name: typeof raw.name === "string" ? raw.name : "",
    email: typeof raw.email === "string" ? raw.email : "",
  };
}

export function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (!getRequestUser(req)) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = getRequestUser(req);
    if (!user) {
      return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
    }
    if (!allowedRoles.includes(user.role)) {
      return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
    }
    next();
  };
}

export function isOwnerOrAdmin(user: AuthUser, ownerId: unknown): boolean {
  if (user.role === "admin") return true;
  if (ownerId == null) return false;
  return String(ownerId) === user.id;
}
