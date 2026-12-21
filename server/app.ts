import dns from "node:dns";
import cookieParser from "cookie-parser";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { connectDB } from "./lib/mongodb.ts";
import { loadUser } from "./middleware/auth.ts";
import { attemptsRouter } from "./routes/attempts.ts";
import { authRouter } from "./routes/auth.ts";
import { contentRouter } from "./routes/content.ts";
import { usersRouter } from "./routes/users.ts";

try {
  process.loadEnvFile(); // reads .env, so plain `node app.ts` works
} catch {}
// Helps when the system DNS cannot resolve mongodb+srv:// (querySrv ECONNREFUSED): DNS_SERVERS=8.8.8.8,1.1.1.1
if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(","));

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.get("/health", (_req, res) => void res.json({ ok: true }));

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
      console.log(`server is running on port ${port}`),
    );
  })
  .catch((err: Error) => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  });
