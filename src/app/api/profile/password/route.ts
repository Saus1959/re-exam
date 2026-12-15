import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { guard, jsonError } from "@/lib/api";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { isValidPassword } from "@/lib/password";

export async function PUT(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const current = typeof body?.current === "string" ? body.current : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!isValidPassword(password)) return jsonError("invalid_input", 400);
  await connectDB();
  const user = await User.findById(g.user.id);
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return jsonError("wrong_password", 400);
  user.passwordHash = await bcrypt.hash(password, 10);
  await user.save();
  return NextResponse.json({ ok: true });
}
