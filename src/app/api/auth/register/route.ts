import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { jsonError } from "@/lib/api";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { isValidPassword } from "@/lib/password";
import { randomInt } from "node:crypto";

const CODE_TTL_MS = 10 * 60 * 1000;

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (
    name.length < 2 ||
    name.length > 80 ||
    email.length > 200 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !isValidPassword(password)
  ) {
    return jsonError("invalid_input", 400);
  }
  try {
    await connectDB();

    const email_code = randomInt(100000, 1000000).toString();
    const [passwordHash, verificationCodeHash] = await Promise.all([
      bcrypt.hash(password, 10),
      bcrypt.hash(email, 10),
    ]);

    const verificationCodeExpires = new Date(Date.now() + CODE_TTL_MS);

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      if (existingUser.emailVerified) return jsonError("email_taken", 409);

      ((existingUser.name = name), (existingUser.passwordHash = passwordHash));
      existingUser.verificationCodeHash = verificationCodeHash;
      existingUser.verificationCodeExpires = verificationCodeExpires;

      await existingUser.save();
    } else {
      await User.create({
        name,
        email,
        emailVerified: false,
        verificationCodeHash,
        verificationCodeExpires,
        passwordHash,
        role: "user",
      });
    }

    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: "user",
    });
  } catch (err) {
    if ((err as { code?: number }).code === 11000)
      return jsonError("email_taken", 409);
    console.error("[register] failed:", err);
    return jsonError("generic", 500);
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}
