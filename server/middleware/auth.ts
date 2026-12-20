import type { NextFunction, Request, Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { connectDB } from "../lib/mongodb.ts";
import { User } from "../models/User.ts";
import type { Role } from "../types/index.ts";

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: SessionUser;
  }
}

const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not defined");
  return new TextEncoder().encode(process.env.JWT_SECRET);
};

export async function startSession(res: Response, userId: string) {
  const token = await new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  res.cookie(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE * 1000,
  });
}

export const endSession = (res: Response) =>
  void res.clearCookie(COOKIE, { path: "/" });

/** Reads the cookie AND loads the user, so deleted users and role changes apply immediately. */
export async function loadUser(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    const token = req.cookies?.[COOKIE];
    if (token) {
      const { payload } = await jwtVerify(token, secret());
      await connectDB();
      const u =
        typeof payload.userId === "string"
          ? await User.findById(payload.userId).lean()
          : null;
      if (u)
        req.user = {
          id: String(u._id),
          name: u.name,
          email: u.email,
          role: u.role,
        };
    }
  } catch {}
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return void res.status(401).json({ error: "unauthorized" });
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return void res.status(401).json({ error: "unauthorized" });
  if (req.user.role !== "admin")
    return void res.status(403).json({ error: "forbidden" });
  next();
}
