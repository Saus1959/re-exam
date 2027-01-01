import bcrypt from "bcryptjs";
import { Router } from "express";
import { ensureAdmin } from "../lib/admin-seed.ts";
import { sendVerificationCode } from "../lib/mail.ts";
import { isValidPassword } from "../lib/password.ts";
import {
  generateVerificationCode,
  hashVerificationCode,
  MAX_VERIFICATION_ATTEMPTS,
  RESEND_COOLDOWN_MS,
  RESEND_COOLDOWN_SECONDS,
  VERIFICATION_CODE_TTL_MS,
  verifyVerificationCode,
} from "../lib/verification.ts";
import { endSession, requireAuth, startSession } from "../middleware/auth.ts";
import { User } from "../models/User.ts";
import { authLimiter, emailLimiter } from "../middleware/rateLimit.ts";

export const authRouter = Router();
const text = (v: unknown) => (typeof v === "string" ? v : "");

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id)
      .select("profilePicture")
      .lean();

    if (!user) {
      return res.status(401).json({ error: "UNAUTHORIZED" });
    }

    return res.json({
      ...req.user!,
      profilePicture: user.profilePicture ?? null,
    });
  } catch (err) {
    return next(err);
  }
});
authRouter.post("/auth/login", authLimiter, async (req, res) => {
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

  if (!user.emailVerified) {
    return void res
      .status(403)
      .json({ error: "email_is_not_verified", email: user.email });
  }

  await startSession(res, String(user._id));
  res.json({ ok: true });
});

authRouter.post("/auth/register", authLimiter, async (req, res) => {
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

  const existingUser = await User.findOne({ email }).select(
    "+verificationCodeHash",
  );

  if (existingUser) {
    if (existingUser.emailVerified) {
      return void res.status(409).json({ error: "email_taken" });
    }

    const lastSentMs = existingUser.verificationLastSent?.getTime() ?? 0;
    const elapsedMs = Date.now() - lastSentMs;

    if (elapsedMs < RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil(
        (RESEND_COOLDOWN_MS - elapsedMs) / 1000,
      );
      return void res.status(429).json({
        error: "resend_cooldown",
        retryAfterSeconds,
      });
    }

    const code = generateVerificationCode();
    const prev = {
      name: existingUser.name,
      passwordHash: existingUser.passwordHash,
      verificationCodeHash: existingUser.verificationCodeHash,
      verificationCodeExpires: existingUser.verificationCodeExpires,
      verificationAttempts: existingUser.verificationAttempts,
      verificationLastSent: existingUser.verificationLastSent,
    };

    existingUser.name = name;
    existingUser.passwordHash = await bcrypt.hash(password, 10);
    existingUser.verificationCodeHash = hashVerificationCode(code);
    existingUser.verificationCodeExpires = new Date(
      Date.now() + VERIFICATION_CODE_TTL_MS,
    );
    existingUser.verificationAttempts = 0;
    existingUser.verificationLastSent = new Date();

    await existingUser.save();

    try {
      await sendVerificationCode(existingUser.email, code);
    } catch (err) {
      existingUser.name = prev.name;
      existingUser.passwordHash = prev.passwordHash;
      existingUser.verificationCodeHash = prev.verificationCodeHash;
      existingUser.verificationCodeExpires = prev.verificationCodeExpires;
      existingUser.verificationAttempts = prev.verificationAttempts;
      existingUser.verificationLastSent = prev.verificationLastSent;
      await existingUser.save().catch((rollbackErr) => {
        console.error("Failed to rollback verification state:", rollbackErr);
      });
      console.error("Failed to send verification email:", err);
      return void res.status(502).json({ error: "email_send_failed" });
    }

    return void res.status(200).json({
      requiresVerification: true,
      email: existingUser.email,
      resendAfterSeconds: RESEND_COOLDOWN_SECONDS,
    });
  }

  const code = generateVerificationCode();
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    role: "user",
    emailVerified: false,
    verificationCodeHash: hashVerificationCode(code),
    verificationCodeExpires: new Date(Date.now() + VERIFICATION_CODE_TTL_MS),
    verificationAttempts: 0,
    verificationLastSent: new Date(),
  }).catch((err: unknown) => {
    if ((err as { code?: number }).code === 11000) return null;
    throw err;
  });

  if (!user) {
    return void res.status(409).json({ error: "email_taken" });
  }

  try {
    await sendVerificationCode(user.email, code);
    console.log(`[register] : ${user.email}, ${user.name} tried to register`);
  } catch (err) {
    await user.deleteOne().catch((deleteErr) => {
      console.error("Failed to delete unverified user:", deleteErr);
    });
    console.error("Failed to send verification email:", err);
    return void res.status(502).json({ error: "email_send_failed" });
  }

  res.status(201).json({
    requiresVerification: true,
    email: user.email,
    resendAfterSeconds: RESEND_COOLDOWN_SECONDS,
  });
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

authRouter.post("/auth/verify-email", authLimiter, async (req, res) => {
  const email = text(req.body?.email).trim().toLowerCase();
  const code = text(req.body?.code).trim();

  if (!/^\d{6}$/.test(code) || !email) {
    return void res.status(400).json({ error: "invalid_input" });
  }

  const user = await User.findOne({ email }).select("+verificationCodeHash");

  if (!user) {
    return void res.status(400).json({ error: "invalid_or_expired_code" });
  }

  if (user.emailVerified) {
    return void res.status(409).json({ error: "email_already_verified" });
  }

  if (!user.verificationCodeHash || !user.verificationCodeExpires) {
    return void res.status(400).json({ error: "invalid_or_expired_code" });
  }

  if (user.verificationCodeExpires.getTime() < Date.now()) {
    return void res.status(400).json({ error: "invalid_or_expired_code" });
  }

  if (user.verificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
    return void res.status(429).json({ error: "too_many_attempts" });
  }

  const isVerified = verifyVerificationCode(code, user.verificationCodeHash);

  if (!isVerified) {
    user.verificationAttempts += 1;
    await user.save();

    if (user.verificationAttempts >= MAX_VERIFICATION_ATTEMPTS) {
      return void res.status(429).json({ error: "too_many_attempts" });
    }

    return void res.status(400).json({
      error: "invalid_code",
      attemptsLeft: MAX_VERIFICATION_ATTEMPTS - user.verificationAttempts,
    });
  }

  user.emailVerified = true;
  user.verificationAttempts = 0;
  user.verificationCodeHash = undefined;
  user.verificationCodeExpires = undefined;
  user.verificationLastSent = undefined;
  await user.save();
  await startSession(res, String(user._id));

  res.status(200).json({
    ok: true,
  });
});

authRouter.post("/auth/resend-code", emailLimiter, async (req, res) => {
  const email = text(req.body?.email).trim().toLowerCase();

  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return void res.status(400).json({ error: "invalid_input" });
  }

  const user = await User.findOne({ email }).select("+verificationCodeHash");

  if (!user || user.emailVerified) {
    return void res.status(200).json({
      ok: true,
      resendAfterSeconds: RESEND_COOLDOWN_SECONDS,
    });
  }

  const lastSentMs = user.verificationLastSent?.getTime() ?? 0;
  const elapsedMs = Date.now() - lastSentMs;

  if (elapsedMs < RESEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil(
      (RESEND_COOLDOWN_MS - elapsedMs) / 1000,
    );
    return void res.status(429).json({
      error: "resend_cooldown",
      retryAfterSeconds,
    });
  }

  const code = generateVerificationCode();
  const prev = {
    verificationCodeHash: user.verificationCodeHash,
    verificationCodeExpires: user.verificationCodeExpires,
    verificationAttempts: user.verificationAttempts,
    verificationLastSent: user.verificationLastSent,
  };

  user.verificationCodeHash = hashVerificationCode(code);
  user.verificationCodeExpires = new Date(
    Date.now() + VERIFICATION_CODE_TTL_MS,
  );
  user.verificationAttempts = 0;
  user.verificationLastSent = new Date();

  await user.save();

  try {
    await sendVerificationCode(user.email, code);
  } catch (err) {
    user.verificationCodeHash = prev.verificationCodeHash;
    user.verificationCodeExpires = prev.verificationCodeExpires;
    user.verificationAttempts = prev.verificationAttempts;
    user.verificationLastSent = prev.verificationLastSent;
    await user.save().catch((rollbackErr) => {
      console.error("Failed to rollback verification state:", rollbackErr);
    });
    console.error("Failed to send verification email:", err);
    return void res.status(502).json({ error: "email_send_failed" });
  }

  res.status(200).json({
    ok: true,
    resendAfterSeconds: RESEND_COOLDOWN_SECONDS,
  });
});
