import bcrypt from "bcryptjs";
import { Router } from "express";
import { ensureAdmin } from "../lib/admin-seed.ts";
import { isValidPassword } from "../lib/password.ts";
import { endSession, requireAuth, startSession } from "../middleware/auth.ts";
import { User } from "../models/User.ts";

export const authRouter = Router();
const text = (v: unknown) => (typeof v === "string" ? v : "");

authRouter.get("/me", requireAuth, (req, res) => void res.json(req.user));

authRouter.post("/auth/login", async (req, res) => {
  const email = text(req.body?.email).trim().toLowerCase();
  const password = text(req.body?.password);
  if (!email || !password)
    return void res.status(400).json({ error: "invalid_input" });
  await ensureAdmin();
  const user = await User.findOne({ email });
  const valid = user
    ? await bcrypt.compare(password, user.passwordHash)
    : false;
  if (!user || !valid) {
    console.warn(
      `[login] ${email}: ${user ? "wrong password" : "no such user in this database"}`,
    );
    return void res.status(401).json({ error: "invalid_credentials" });
  }
  await startSession(res, String(user._id));
  res.json({ ok: true });
});

authRouter.post("/auth/register", async (req, res) => {
  const name = text(req.body?.name).trim();
  const email = text(req.body?.email).trim().toLowerCase();
  const password = text(req.body?.password);
  if (
    name.length < 2 ||
    name.length > 80 ||
    email.length > 200 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !isValidPassword(password)
  ) {
    return void res.status(400).json({ error: "invalid_input" });
  }
  if (await User.exists({ email }))
    return void res.status(409).json({ error: "email_taken" });
  try {
    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: "user",
    });
    await startSession(res, String(user._id));
  } catch (err) {
    if ((err as { code?: number }).code === 11000)
      return void res.status(409).json({ error: "email_taken" });
    throw err;
  }
  res.status(201).json({ ok: true });
});

authRouter.post("/auth/logout", (_req, res) => {
  endSession(res);
  res.json({ ok: true });
});

authRouter.put("/profile/password", requireAuth, async (req, res) => {
  const password = text(req.body?.password);
  if (!isValidPassword(password))
    return void res.status(400).json({ error: "invalid_input" });
  const user = await User.findById(req.user!.id);
  if (
    !user ||
    !(await bcrypt.compare(text(req.body?.current), user.passwordHash))
  )
    return void res.status(400).json({ error: "wrong_password" });
  user.passwordHash = await bcrypt.hash(password, 10);
  await user.save();
  res.json({ ok: true });
});
