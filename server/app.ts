import dns from "node:dns";
import cookieParser from "cookie-parser";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { connectDB, pingDB } from "./lib/mongodb.ts";
import { loadUser } from "./middleware/auth.ts";
import { attemptsRouter } from "./routes/attempts.ts";
import { authRouter } from "./routes/auth.ts";
import { contentRouter } from "./routes/content.ts";
import { usersRouter } from "./routes/users.ts";
import { logger } from "./lib/logger.ts";
import { httpLogger } from "./middleware/httpLogger.ts";
import { notFoundHandler } from "./middleware/notFound.ts";
import { errorHandler } from "./middleware/errorHandler.ts";

try {
  process.loadEnvFile(); // reads .env, so plain `node app.ts` works
} catch {}
// Helps when the system DNS cannot resolve mongodb+srv:// (querySrv ECONNREFUSED): DNS_SERVERS=8.8.8.8,1.1.1.1
if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(","));

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(httpLogger);
app.use("/api", notFoundHandler);
app.use(errorHandler);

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
);
app.use(
  "/api",
  (_req, res) => void res.status(404).json({ error: "not_found" }),
);

app.use(
  (
    err: Error & { status?: number },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    if (err.status === 400)
      return void res.status(400).json({ error: "invalid_input" }); // malformed JSON
    console.error(err);
    res.status(500).json({ error: "generic" });
  },
);

const port = Number(process.env.PORT) || 4000;

connectDB()
  .then((db) => {
    console.log(`MongoDB connected (database: ${db.connection.name})`);
    app.listen(port, "0.0.0.0", () =>
      logger.info(`server is running on port ${port}`),
    );
  })
  .catch((err: Error) => {
    logger.fatal({ err }, "MongoDB connection failed");
    process.exit(1);
  });
