import { Router } from "express";
import { listCategories } from "../lib/categories.ts";
import { getExam, listExams } from "../lib/exams.ts";
import { getLeaderboard } from "../lib/leaderboard.ts";
import { isObjectId } from "../lib/utils.ts";
import { sanitizeExam } from "../lib/validation.ts";
import { requireAdmin, requireAuth } from "../middleware/auth.ts";
import { Attempt } from "../models/Attempt.ts";
import { Category } from "../models/Category.ts";
import { Exam } from "../models/Exam.ts";

export const contentRouter = Router();
const notFound = { error: "not_found" };
const bad = { error: "invalid_input" };

// ---- exams ----
contentRouter.get("/exams", requireAuth, async (req, res) => {
  res.json(await listExams(req.query.published === "1" || req.user!.role !== "admin"));
});

contentRouter.get("/exams/:id", requireAuth, async (req, res) => {
  const exam = await getExam(String(req.params.id));
  const admin = req.user!.role === "admin";
  if (!exam || (!exam.published && !admin)) return void res.status(404).json(notFound);
  // Answers stay hidden until the student has finished the exam once.
  const reveal = admin || !!(await Attempt.exists({ user: req.user!.id, exam: exam.id, status: "finished" }));
  res.json(reveal ? exam : { ...exam, questions: exam.questions.map((q) => ({ ...q, correctIndex: -1, explanation: { en: "", az: "" } })) });
});

contentRouter.post("/exams", requireAdmin, async (req, res) => {
  const input = sanitizeExam(req.body);
  if (!input || !(await Category.exists({ _id: input.category }))) return void res.status(400).json(bad);
  const exam = await Exam.create(input);
  res.status(201).json({ id: String(exam._id) });
});

contentRouter.put("/exams/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  if (!isObjectId(id)) return void res.status(404).json(notFound);
  const input = sanitizeExam(req.body);
  if (!input || !(await Category.exists({ _id: input.category }))) return void res.status(400).json(bad);
  res.status((await Exam.findByIdAndUpdate(id, input)) ? 200 : 404).json({ ok: true });
});

contentRouter.delete("/exams/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  if (!isObjectId(id)) return void res.status(404).json(notFound);
  await Exam.deleteOne({ _id: id });
  await Attempt.deleteMany({ exam: id });
  res.json({ ok: true });
});

// ---- categories ----
contentRouter.get("/categories", requireAuth, async (_req, res) => void res.json(await listCategories()));

async function save(body: Record<string, unknown> | undefined, id?: string) {
  const s = (k: string) => String(body?.[k] ?? "").trim().slice(0, 200);
  const data = { slug: s("slug").toLowerCase(), name: { az: s("nameAz"), en: s("nameEn") }, description: { az: s("descAz"), en: s("descEn") }, order: Number(s("order")) || 0 };
  if (!/^[a-z0-9-]{2,50}$/.test(data.slug) || !(data.name.az || data.name.en)) return { status: 400, body: bad };
  try {
    if (!id) await Category.create(data);
    else if (!(await Category.findByIdAndUpdate(id, data))) return { status: 404, body: notFound };
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return { status: 409, body: { error: "slug_taken" } };
    throw err;
  }
  return { status: 200, body: { ok: true } };
}

contentRouter.post("/categories", requireAdmin, async (req, res) => {
  const r = await save(req.body);
  res.status(r.status).json(r.body);
});

contentRouter.put("/categories/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  if (!isObjectId(id)) return void res.status(404).json(notFound);
  const r = await save(req.body, id);
  res.status(r.status).json(r.body);
});

contentRouter.delete("/categories/:id", requireAdmin, async (req, res) => {
  const id = String(req.params.id);
  if (!isObjectId(id)) return void res.status(404).json(notFound);
  if (await Exam.exists({ category: id })) return void res.status(409).json({ error: "category_in_use" });
  await Category.deleteOne({ _id: id });
  res.json({ ok: true });
});

// ---- leaderboard ----
contentRouter.get("/leaderboard", requireAuth, async (req, res) => {
  const c = String(req.query.category ?? "");
  res.json(await getLeaderboard(isObjectId(c) ? c : undefined));
});
