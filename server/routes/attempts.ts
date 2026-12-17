import { Router } from "express";
import { finalizeAttempt, getAttempt, listAttemptsForUser, listRecentAttempts } from "../lib/attempts.ts";
import { isObjectId } from "../lib/utils.ts";
import { requireAdmin, requireAuth } from "../middleware/auth.ts";
import { Attempt } from "../models/Attempt.ts";
import { Exam } from "../models/Exam.ts";

export const attemptsRouter = Router();
const GRACE_MS = 30_000;
const notFound = { error: "not_found" };

/** Starts an exam, or returns the attempt that is already running. */
attemptsRouter.post("/attempts", requireAuth, async (req, res) => {
  const examId = typeof req.body?.examId === "string" ? req.body.examId : "";
  if (!isObjectId(examId)) return void res.status(404).json(notFound);
  const user = req.user!;
  const exam = await Exam.findById(examId);
  if (!exam || (!exam.published && user.role !== "admin")) return void res.status(404).json({ error: "exam_unavailable" });

  const running = await Attempt.findOne({ user: user.id, exam: examId, status: "in_progress" });
  if (running) {
    if (running.expiresAt.getTime() > Date.now()) return void res.json({ id: String(running._id) });
    await finalizeAttempt(String(running._id), []); // expired while away
  }
  const startedAt = new Date();
  const attempt = await Attempt.create({
    user: user.id,
    exam: examId,
    examTitle: { en: exam.title.en, az: exam.title.az },
    total: exam.questions.length,
    startedAt,
    expiresAt: new Date(startedAt.getTime() + exam.durationMinutes * 60_000),
  });
  res.status(201).json({ id: String(attempt._id) });
});

attemptsRouter.get("/attempts/mine", requireAuth, async (req, res) => void res.json(await listAttemptsForUser(req.user!.id)));

attemptsRouter.get("/attempts", requireAdmin, async (req, res) => {
  res.json(await listRecentAttempts(Math.min(Number(req.query.limit) || 20, 200)));
});

attemptsRouter.get("/attempts/:id", requireAuth, async (req, res) => {
  const id = String(req.params.id);
  let attempt = await getAttempt(id);
  if (!attempt || (attempt.userId !== req.user!.id && req.user!.role !== "admin")) return void res.status(404).json(notFound);
  if (attempt.status === "in_progress" && new Date(attempt.expiresAt).getTime() <= Date.now()) {
    await finalizeAttempt(id, []); // deadline passed while the student was away
    attempt = (await getAttempt(id)) ?? attempt;
  }
  res.json(attempt);
});

attemptsRouter.post("/attempts/:id/submit", requireAuth, async (req, res) => {
  const id = String(req.params.id);
  if (!isObjectId(id)) return void res.status(404).json(notFound);
  const attempt = await Attempt.findById(id);
  if (!attempt || String(attempt.user) !== req.user!.id) return void res.status(404).json(notFound);
  if (attempt.status === "finished") return void res.json({ ok: true });
  const answers = Array.isArray(req.body?.answers) ? (req.body.answers as unknown[]) : [];
  const late = Date.now() > attempt.expiresAt.getTime() + GRACE_MS; // late answers are ignored
  await finalizeAttempt(id, late ? [] : answers);
  res.json({ ok: true });
});

attemptsRouter.delete("/attempts/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  const r = isObjectId(id) ? await Attempt.deleteOne({ _id: id, status: "finished" }) : { deletedCount: 0 };
  res.status(r.deletedCount ? 200 : 404).json(r.deletedCount ? { ok: true } : notFound);
});
