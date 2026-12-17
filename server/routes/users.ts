import bcrypt from "bcryptjs";
import { Router } from "express";
import { getAdminOverview, listUsers } from "../lib/stats.ts";
import { isObjectId } from "../lib/utils.ts";
import { requireAdmin } from "../middleware/auth.ts";
import { Attempt } from "../models/Attempt.ts";
import { User } from "../models/User.ts";

export const usersRouter = Router();
usersRouter.use(["/admin", "/users"], requireAdmin);

usersRouter.get("/admin/overview", async (_req, res) => void res.json(await getAdminOverview()));
usersRouter.get("/users", async (_req, res) => void res.json(await listUsers()));

usersRouter.post("/users", async (req, res) => {
  const b = req.body ?? {};
  const name = String(b.name ?? "").trim();
  const email = String(b.email ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) return void res.status(400).json({ error: "invalid_input" });
  if (await User.exists({ email })) return void res.status(409).json({ error: "email_taken" });
  await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10), role: b.role === "admin" ? "admin" : "user" });
  res.status(201).json({ ok: true });
});

// Admins cannot change or delete their own account.
usersRouter.use("/users/:id", (req, res, next) => {
  const id = String(req.params.id);
  if (!isObjectId(id)) return void res.status(404).json({ error: "not_found" });
  if (id === req.user!.id) return void res.status(403).json({ error: "forbidden" });
  next();
});

usersRouter.patch("/users/:id", async (req, res) => {
  const role = req.body?.role;
  if (role !== "admin" && role !== "user") return void res.status(400).json({ error: "invalid_input" });
  const r = await User.updateOne({ _id: req.params.id }, { role });
  res.status(r.matchedCount ? 200 : 404).json(r.matchedCount ? { ok: true } : { error: "not_found" });
});

usersRouter.delete("/users/:id", async (req, res) => {
  await User.deleteOne({ _id: req.params.id });
  await Attempt.deleteMany({ user: req.params.id });
  res.json({ ok: true });
});
