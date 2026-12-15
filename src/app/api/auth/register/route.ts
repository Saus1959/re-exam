import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { jsonError } from "@/lib/api";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { createSession } from "@/lib/auth";
import { isValidPassword } from "@/lib/password";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (name.length < 2 || name.length > 80 || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !isValidPassword(password)) {
    return jsonError("invalid_input", 400);
  }
  try {
    await connectDB();
    if (await User.exists({ email })) return jsonError("email_taken", 409);
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10), role: "user" });
    await createSession(String(user._id));
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return jsonError("email_taken", 409);
    console.error("[register] failed:", err);
    return jsonError("generic", 500);
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
