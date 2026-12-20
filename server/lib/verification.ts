import dotenv from "dotenv";
import { configDotenv } from "dotenv";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

dotenv.config();

export const VERIFICATION_CODE_TTL_MINUTES = 15;
export const VERIFICATION_CODE_TTL_MS =
  VERIFICATION_CODE_TTL_MINUTES * 60 * 1000;
export const MAX_VERIFICATION_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 60;
export const RESEND_COOLDOWN_MS = RESEND_COOLDOWN_SECONDS * 1000;

const getVerificationSecret = (): string => {
  const secret = process.env.VERIFICATION_SECRET || process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("VERIFICATION_SECRET or JWT_SECRET is not defined!");
  }

  return secret;
};

export const generateVerificationCode = (): string =>
  String(randomInt(0, 1_000_000)).padStart(6, "0");

export const hashVerificationCode = (code: string): string => {
  return createHmac("sha256", getVerificationSecret())
    .update(code)
    .digest("hex");
};

export const verifyVerificationCode = (
  code: string,
  expectedHash: string,
): boolean => {
  const actualBuffer = Buffer.from(hashVerificationCode(code), "hex");
  const expectedBuffer = Buffer.from(expectedHash, "hex");

  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualBuffer, expectedBuffer);
};
