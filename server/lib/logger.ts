import "dotenv/config";
import pino from "pino";

const isProd = process.env.NODE_ENV === "production";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isProd ? "info" : "debug"),
  base: {
    service: "re-exam-api",
    env: process.env.NODE_ENV ?? "development",
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
      "password",
      "currentPassword",
      "newPassword",
      "token",
      "otp",
      "verificationCode",
      "apiKey",
      "*.password",
      "*.token",
      "*.otp",
      "*.verificationCode",
      "*.apiKey",
    ],
    censor: "[Redacted]",
  },
  ...(isProd
    ? {}
    : {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:HH:MM:ss",
            ignore: "pid,hostname",
          },
        },
      }),
});
