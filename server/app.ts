import type { Server } from "node:http";
import helmet from "helmet";
import dns from "node:dns";
import cookieParser from "cookie-parser";
import express from "express";
import { connectDB, pingDB, closeDB } from "./lib/mongodb.ts";
import { loadUser } from "./middleware/auth.ts";
import { attemptsRouter } from "./routes/attempts.ts";
import { authRouter } from "./routes/auth.ts";
import { contentRouter } from "./routes/content.ts";
import { usersRouter } from "./routes/users.ts";
import { logger } from "./lib/logger.ts";
import { httpLogger } from "./middleware/httpLogger.ts";
import { notFoundHandler } from "./middleware/notFound.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { adminAuditRouter } from "./routes/adminAudit.ts";
import { authorApplicationsRouter } from "./routes/authorApplication.ts";
import { commentsRouter } from "./routes/comment.ts";
import profileRouter from "./routes/profile.ts";

try {
  process.loadEnvFile(); // reads .env, so plain `node app.ts` works
} catch {}
// Helps when the system DNS cannot resolve mongodb+srv:// (querySrv ECONNREFUSED): DNS_SERVERS=8.8.8.8,1.1.1.1
if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(","));

const app = express();

const parsedHops = Number.parseInt(process.env.TRUST_PROXY_HOPS ?? "0", 10);
const trustProxyHops =
  Number.isInteger(parsedHops) && parsedHops >= 0 ? parsedHops : 0;
app.set("trust proxy", trustProxyHops);

app.use(httpLogger);
app.use(helmet());

app.get("/health", (_req, res) => void res.json({ ok: true }));

app.get("/ready", async (req, res) => {
  try {
    await pingDB();
    res.json({ ok: true, db: "up" });
  } catch (err) {
    req.log.warn({ err }, "Readiness check failed!");
    res.status(503).json({ ok: false, db: "down" });
  }
});

app.use(
  "/api",
  express.json({ limit: "5mb" }),
  cookieParser(),
  loadUser,
  authRouter,
  usersRouter,
  contentRouter,
  attemptsRouter,
  adminAuditRouter,
  authorApplicationsRouter,
  commentsRouter,
);

app.use("/api/profile", profileRouter);

app.use("/api", notFoundHandler);
app.use(errorHandler);

const port = Number(process.env.PORT) || 4000;

let server: Server | undefined;
let isShuttingDown = false;

async function shutdown(signal: string, exitCode = 0): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, "Shutdown started");

  const forceTimer = setTimeout(() => {
    logger.fatal({ signal }, "Shutdown timed out, forcing exit");
    process.exit(1);
  }, 10_000);
  forceTimer.unref();

  try {
    const activeServer = server;
    if (activeServer) {
      activeServer.closeIdleConnections?.();
      await new Promise<void>((resolve, reject) => {
        activeServer.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await closeDB();
    clearTimeout(forceTimer);
    logger.info({ signal }, "Shutdown complete");
    process.exit(exitCode);
  } catch (err) {
    clearTimeout(forceTimer);
    logger.fatal({ err, signal }, "Shutdown failed");
    process.exit(1);
  }
}

process.on("SIGTERM", () => {
  void shutdown("SIGTERM", 0);
});

process.on("SIGINT", () => {
  void shutdown("SIGINT", 0);
});

process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "Unhandled promise rejection");
  void shutdown("unhandledRejection", 1);
});

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception");
  void shutdown("uncaughtException", 1);
});

connectDB()
  .then((db) => {
    logger.info({ database: db.connection.name }, "MongoDB connected");
    server = app.listen(port, "0.0.0.0", () => {
      logger.info({ port }, "Server is running");
    });
  })
  .catch((err: Error) => {
    logger.fatal({ err }, "MongoDB connection failed");
    process.exit(1);
  });
