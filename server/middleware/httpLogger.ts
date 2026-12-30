import { randomUUID } from "node:crypto";
import type { IncomingMessage } from "node:http";
import { logger } from "../lib/logger.ts";
import { pinoHttp } from "pino-http";

const REQUEST_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;

const resolveRequestId = (req: IncomingMessage): string => {
  const incoming = req.headers["x-request-id"];
  if (typeof incoming === "string" && REQUEST_ID_RE.test(incoming))
    return incoming;
  return randomUUID();
};

function getFullUrl(req: IncomingMessage): string {
  if ("originalUrl" in req && typeof req.originalUrl === "string") {
    return req.originalUrl;
  }
  return req.url ?? "";
}

export const httpLogger = pinoHttp({
  logger,
  genReqId(req, res) {
    const id = resolveRequestId(req);
    res.setHeader("X-Request-Id", id);
    return id;
  },
  autoLogging: {
    ignore(req) {
      const pathname = req.url?.split("?")[0];
      return pathname === "/health" || pathname === "/ready";
    },
  },
  customSuccessMessage(req, res) {
    return `${req.method} ${getFullUrl(req)} ${res.statusCode}`;
  },
  customErrorMessage(req, res, err) {
    return `${req.method} ${getFullUrl(req)} ${res.statusCode} - ${err.message}`;
  },
  customLogLevel(_req, res, err) {
    if (res.statusCode >= 500 || err) return "error";
    if (res.statusCode >= 400) return "warn";
    return "info";
  },
});
