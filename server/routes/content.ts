import { Router } from "express";
import { Types } from "mongoose";
import { AppError } from "../lib/AppError.ts";
import { writeAuditLog } from "../lib/audit.ts";
import { listCategories } from "../lib/categories.ts";
import { getExam, listExams } from "../lib/exams.ts";
import { getLeaderboard } from "../lib/leaderboard.ts";
import { isObjectId } from "../lib/utils.ts";
import { sanitizeExam } from "../lib/validation.ts";
import { requireAdmin, requireAuth } from "../middleware/auth.ts";
import {
  getRequestUser,
  isOwnerOrAdmin,
  requireRole,
} from "../middleware/requireRole.ts";
import { Attempt } from "../models/Attempt.ts";
import { Category } from "../models/Category.ts";
import {
  EXAM_SOURCES,
  EXAM_STATUSES,
  Exam,
  type ExamSource,
  type ExamStatus,
} from "../models/Exam.ts";

export const contentRouter = Router();
const notFound = { error: "not_found" };
const bad = { error: "invalid_input" };

interface RawQuestion {
  text?: { en?: string; az?: string };
  options?: Array<{ en?: string; az?: string }>;
  correctIndex?: number;
  explanation?: { en?: string; az?: string };
}

function normalizeText(value?: string): string {
  return String(value ?? "").trim();
}

function getExamLabel(title?: { en?: string; az?: string }): string {
  return normalizeText(title?.az) || normalizeText(title?.en) || "Untitled";
}

function resolveExamStatus(doc: {
  status?: unknown;
  published?: boolean;
}): ExamStatus {
  if (
    typeof doc.status === "string" &&
    EXAM_STATUSES.includes(doc.status as ExamStatus)
  ) {
    return doc.status as ExamStatus;
  }
  return doc.published ? "published" : "draft";
}

function resolveExamSource(doc: { source?: unknown }): ExamSource {
  return doc.source === "community" ? "community" : "official";
}

function validateQuestionsForPublish(questions: RawQuestion[]): string | null {
  if (!Array.isArray(questions) || questions.length < 1) {
    return "Exam must contain at least 1 question before publishing";
  }
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const hasTitle = Boolean(
      normalizeText(q?.text?.en) || normalizeText(q?.text?.az),
    );
    if (!hasTitle) {
      return `Question #${i + 1} must have text`;
    }
    const opts = Array.isArray(q?.options) ? q.options : [];
    if (opts.length < 2) {
      return `Question #${i + 1} must have at least 2 options`;
    }
    for (let j = 0; j < opts.length; j++) {
      if (!normalizeText(opts[j]?.en) && !normalizeText(opts[j]?.az)) {
        return `Question #${i + 1}, option #${j + 1} is empty`;
      }
    }
    if (
      typeof q?.correctIndex !== "number" ||
      !Number.isInteger(q.correctIndex) ||
      q.correctIndex < 0 ||
      q.correctIndex >= opts.length
    ) {
      return `Question #${i + 1} has an invalid correctIndex`;
    }
  }
  return null;
}

function diffQuestions(prev: RawQuestion[], next: RawQuestion[]) {
  let questionsChanged = prev.length !== next.length;
  let answerKeysChanged = prev.length !== next.length;

  const minLen = Math.min(prev.length, next.length);
  for (let i = 0; i < minLen; i++) {
    const p = prev[i];
    const n = next[i];
    if (p?.correctIndex !== n?.correctIndex) {
      answerKeysChanged = true;
      questionsChanged = true;
    }
    if (questionsChanged) continue;

    if (
      normalizeText(p?.text?.en) !== normalizeText(n?.text?.en) ||
      normalizeText(p?.text?.az) !== normalizeText(n?.text?.az) ||
      normalizeText(p?.explanation?.en) !== normalizeText(n?.explanation?.en) ||
      normalizeText(p?.explanation?.az) !== normalizeText(n?.explanation?.az)
    ) {
      questionsChanged = true;
      continue;
    }

    const pOpts = Array.isArray(p?.options) ? p.options : [];
    const nOpts = Array.isArray(n?.options) ? n.options : [];
    if (pOpts.length !== nOpts.length) {
      questionsChanged = true;
      continue;
    }
    for (let j = 0; j < pOpts.length; j++) {
      if (
        normalizeText(pOpts[j]?.en) !== normalizeText(nOpts[j]?.en) ||
        normalizeText(pOpts[j]?.az) !== normalizeText(nOpts[j]?.az)
      ) {
        questionsChanged = true;
        break;
      }
    }
  }

  return {
    questionCountBefore: prev.length,
    questionCountAfter: next.length,
    questionsChanged,
    answerKeysChanged,
  };
}

// ---- exams ----
contentRouter.get("/exams", requireAuth, async (req, res, next) => {
  try {
    const user = getRequestUser(req)!;
    const isAdmin = user.role === "admin";
    const publishedOnly = !isAdmin || req.query.published === "1";
    const items = await listExams(publishedOnly);

    const ids = items
      .map((item) => {
        const raw = item as { id?: unknown; _id?: unknown };
        return String(raw.id ?? raw._id ?? "");
      })
      .filter((id) => isObjectId(id));

    const metas = ids.length
      ? await Exam.find({ _id: { $in: ids } })
          .select("author source status published publishedAt archivedAt")
          .lean()
      : [];

    const metaMap = new Map(metas.map((m) => [String(m._id), m]));

    const sourceFilter = String(req.query.source ?? "").trim();
    const statusFilter = String(req.query.status ?? "").trim();

    if (sourceFilter && !EXAM_SOURCES.includes(sourceFilter as ExamSource)) {
      return next(
        new AppError(400, "VALIDATION_ERROR", "Invalid source filter"),
      );
    }
    if (
      isAdmin &&
      statusFilter &&
      !EXAM_STATUSES.includes(statusFilter as ExamStatus)
    ) {
      return next(
        new AppError(400, "VALIDATION_ERROR", "Invalid status filter"),
      );
    }

    const enriched = items
      .map((item) => {
        const raw = item as {
          id?: unknown;
          _id?: unknown;
          published?: boolean;
        };
        const id = String(raw.id ?? raw._id ?? "");
        const meta = metaMap.get(id);
        const status = meta
          ? resolveExamStatus(meta)
          : resolveExamStatus({ published: raw.published });
        const source = meta ? resolveExamSource(meta) : "official";
        return {
          ...item,
          author: meta?.author ? String(meta.author) : null,
          source,
          status,
          published: status === "published",
          publishedAt: meta?.publishedAt ?? null,
          archivedAt: meta?.archivedAt ?? null,
        };
      })
      .filter((item) => {
        if (publishedOnly && item.status !== "published") return false;
        if (sourceFilter && item.source !== sourceFilter) return false;
        if (isAdmin && statusFilter && item.status !== statusFilter)
          return false;
        return true;
      });

    res.json(enriched);
  } catch (err) {
    next(err);
  }
});

contentRouter.get(
  "/exams/mine",
  requireRole("author", "admin"),
  async (req, res, next) => {
    try {
      const user = getRequestUser(req)!;
      const showAll = user.role === "admin" && req.query.scope === "all";
      const filter: Record<string, unknown> = showAll
        ? {}
        : { author: new Types.ObjectId(user.id) };

      const statusParam = String(req.query.status ?? "").trim();
      if (statusParam) {
        if (!EXAM_STATUSES.includes(statusParam as ExamStatus)) {
          return next(
            new AppError(400, "VALIDATION_ERROR", "Invalid status filter"),
          );
        }
        if (statusParam === "published") {
          filter.$or = [
            { status: "published" },
            { status: { $exists: false }, published: true },
          ];
        } else if (statusParam === "draft") {
          filter.$or = [
            { status: "draft" },
            { status: { $exists: false }, published: false },
          ];
        } else {
          filter.status = "archived";
        }
      }

      const docs = await Exam.find(filter)
        .sort({ updatedAt: -1 })
        .select(
          "title description category difficulty durationMinutes passingScore published author source status publishedAt archivedAt questions createdAt updatedAt",
        )
        .lean();

      const ids = docs.map((d) => d._id);
      const counts = ids.length
        ? await Attempt.aggregate<{ _id: Types.ObjectId; count: number }>([
            { $match: { exam: { $in: ids } } },
            { $group: { _id: "$exam", count: { $sum: 1 } } },
          ])
        : [];

      const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

      res.json(
        docs.map((d) => {
          const status = resolveExamStatus(d);
          return {
            id: String(d._id),
            title: d.title,
            description: d.description,
            category: String(d.category),
            difficulty: d.difficulty,
            durationMinutes: d.durationMinutes,
            passingScore: d.passingScore,
            author: d.author ? String(d.author) : null,
            source: resolveExamSource(d),
            status,
            published: status === "published",
            publishedAt: d.publishedAt ?? null,
            archivedAt: d.archivedAt ?? null,
            questionCount: Array.isArray(d.questions) ? d.questions.length : 0,
            attemptCount: countMap.get(String(d._id)) ?? 0,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
          };
        }),
      );
    } catch (err) {
      next(err);
    }
  },
);

contentRouter.get("/exams/:id", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!isObjectId(id)) return void res.status(404).json(notFound);

    const user = getRequestUser(req)!;
    const [exam, meta] = await Promise.all([
      getExam(id),
      Exam.findById(id)
        .select("author source status published publishedAt archivedAt")
        .lean(),
    ]);

    if (!exam || !meta) return void res.status(404).json(notFound);

    const canManage = isOwnerOrAdmin(user, meta.author);
    const status = resolveExamStatus(meta);
    if (status !== "published" && !canManage) {
      return void res.status(404).json(notFound);
    }

    // Answers stay hidden until the student has finished the exam once (owner and admin always see them).
    const reveal =
      canManage ||
      !!(await Attempt.exists({
        user: user.id,
        exam: exam.id,
        status: "finished",
      }));

    res.json({
      ...exam,
      author: meta.author ? String(meta.author) : null,
      source: resolveExamSource(meta),
      status,
      published: status === "published",
      publishedAt: meta.publishedAt ?? null,
      archivedAt: meta.archivedAt ?? null,
      questions: reveal
        ? exam.questions
        : exam.questions.map((q) => ({
            ...q,
            correctIndex: -1,
            explanation: { en: "", az: "" },
          })),
    });
  } catch (err) {
    next(err);
  }
});

contentRouter.post(
  "/exams",
  requireRole("author", "admin"),
  async (req, res, next) => {
    try {
      const user = getRequestUser(req)!;
      const input = sanitizeExam(req.body);
      if (!input || !(await Category.exists({ _id: input.category }))) {
        return void res.status(400).json(bad);
      }

      const rawStatus = req.body?.status;
      const status: ExamStatus =
        rawStatus === "draft" || rawStatus === "published"
          ? rawStatus
          : input.published
            ? "published"
            : "draft";

      if (status === "published") {
        const problem = validateQuestionsForPublish(input.questions);
        if (problem) {
          return next(new AppError(400, "EXAM_NOT_READY_TO_PUBLISH", problem));
        }
      }

      const source: ExamSource =
        user.role === "admin" ? "official" : "community";
      const isPublished = status === "published";

      const exam = await Exam.create({
        ...input,
        author: new Types.ObjectId(user.id),
        source,
        status,
        published: isPublished,
        ...(isPublished ? { publishedAt: new Date() } : {}),
      });

      const label = getExamLabel(input.title);
      await writeAuditLog(req, {
        action: "TEST_CREATED",
        target: { type: "test", id: exam._id, label },
        meta: {
          source,
          status,
          questionCount: input.questions.length,
        },
      });

      if (isPublished) {
        await writeAuditLog(req, {
          action: "TEST_PUBLISHED",
          target: { type: "test", id: exam._id, label },
          meta: { source, publishedOnCreate: true },
        });
      }

      res.status(201).json({
        id: String(exam._id),
        source,
        status,
        published: isPublished,
      });
    } catch (err) {
      next(err);
    }
  },
);

contentRouter.put(
  "/exams/:id",
  requireRole("author", "admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) return void res.status(404).json(notFound);

      const user = getRequestUser(req)!;
      const existing = await Exam.findById(id).lean();
      if (!existing) return void res.status(404).json(notFound);

      if (!isOwnerOrAdmin(user, existing.author)) {
        return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
      }

      const input = sanitizeExam(req.body);
      if (!input || !(await Category.exists({ _id: input.category }))) {
        return void res.status(400).json(bad);
      }

      const prevStatus = resolveExamStatus(existing);
      const rawStatus = req.body?.status;
      let nextStatus: ExamStatus = prevStatus;

      if (
        typeof rawStatus === "string" &&
        EXAM_STATUSES.includes(rawStatus as ExamStatus)
      ) {
        nextStatus = rawStatus as ExamStatus;
      } else if (typeof req.body?.published === "boolean") {
        if (req.body.published) {
          nextStatus = "published";
        } else if (prevStatus !== "archived") {
          nextStatus = "draft";
        }
      }

      if (nextStatus === "published") {
        const problem = validateQuestionsForPublish(input.questions);
        if (problem) {
          return next(new AppError(400, "EXAM_NOT_READY_TO_PUBLISH", problem));
        }
      }

      const isPublished = nextStatus === "published";
      const setData: Record<string, unknown> = {
        ...input,
        status: nextStatus,
        published: isPublished,
      };
      const unsetData: Record<string, 1> = {};

      if (isPublished && !existing.publishedAt) {
        setData.publishedAt = new Date();
      }
      if (nextStatus === "archived" && prevStatus !== "archived") {
        setData.archivedAt = new Date();
        setData.archivedBy = new Types.ObjectId(user.id);
      } else if (nextStatus !== "archived" && prevStatus === "archived") {
        unsetData.archivedAt = 1;
        unsetData.archivedBy = 1;
      }

      const updateQuery: Record<string, unknown> = { $set: setData };
      if (Object.keys(unsetData).length > 0) {
        updateQuery.$unset = unsetData;
      }

      await Exam.updateOne({ _id: id }, updateQuery);

      const label = getExamLabel(input.title);
      const qDiff = diffQuestions(
        Array.isArray(existing.questions) ? existing.questions : [],
        Array.isArray(input.questions) ? input.questions : [],
      );

      await writeAuditLog(req, {
        action: "TEST_UPDATED",
        target: { type: "test", id: existing._id, label },
        meta: {
          prevStatus,
          nextStatus,
          statusChanged: prevStatus !== nextStatus,
          ...qDiff,
        },
      });

      if (prevStatus !== nextStatus) {
        const transitionAction =
          nextStatus === "archived"
            ? "TEST_ARCHIVED"
            : prevStatus === "archived"
              ? "TEST_RESTORED"
              : nextStatus === "published"
                ? "TEST_PUBLISHED"
                : null;

        if (transitionAction) {
          await writeAuditLog(req, {
            action: transitionAction,
            target: { type: "test", id: existing._id, label },
            meta: { prevStatus, nextStatus },
          });
        }
      }

      res.json({ ok: true, status: nextStatus, published: isPublished });
    } catch (err) {
      next(err);
    }
  },
);

contentRouter.post(
  "/exams/:id/publish",
  requireRole("author", "admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) return void res.status(404).json(notFound);

      const user = getRequestUser(req)!;
      const existing = await Exam.findById(id).lean();
      if (!existing) return void res.status(404).json(notFound);

      if (!isOwnerOrAdmin(user, existing.author)) {
        return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
      }

      const problem = validateQuestionsForPublish(
        Array.isArray(existing.questions) ? existing.questions : [],
      );
      if (problem) {
        return next(new AppError(400, "EXAM_NOT_READY_TO_PUBLISH", problem));
      }

      const prevStatus = resolveExamStatus(existing);
      await Exam.updateOne(
        { _id: id },
        {
          $set: {
            status: "published",
            published: true,
            ...(existing.publishedAt ? {} : { publishedAt: new Date() }),
          },
          $unset: { archivedAt: 1, archivedBy: 1 },
        },
      );

      if (prevStatus !== "published") {
        await writeAuditLog(req, {
          action:
            prevStatus === "archived" ? "TEST_RESTORED" : "TEST_PUBLISHED",
          target: {
            type: "test",
            id: existing._id,
            label: getExamLabel(existing.title),
          },
          meta: { prevStatus, nextStatus: "published" },
        });
      }

      res.json({ ok: true, status: "published", published: true });
    } catch (err) {
      next(err);
    }
  },
);

contentRouter.post(
  "/exams/:id/archive",
  requireRole("author", "admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) return void res.status(404).json(notFound);

      const user = getRequestUser(req)!;
      const existing = await Exam.findById(id).lean();
      if (!existing) return void res.status(404).json(notFound);

      if (!isOwnerOrAdmin(user, existing.author)) {
        return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
      }

      const prevStatus = resolveExamStatus(existing);
      await Exam.updateOne(
        { _id: id },
        {
          $set: {
            status: "archived",
            published: false,
            archivedAt: new Date(),
            archivedBy: new Types.ObjectId(user.id),
          },
        },
      );

      if (prevStatus !== "archived") {
        await writeAuditLog(req, {
          action: "TEST_ARCHIVED",
          target: {
            type: "test",
            id: existing._id,
            label: getExamLabel(existing.title),
          },
          meta: { prevStatus, nextStatus: "archived" },
        });
      }

      res.json({ ok: true, status: "archived", published: false });
    } catch (err) {
      next(err);
    }
  },
);

contentRouter.post(
  "/exams/:id/restore",
  requireRole("author", "admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) return void res.status(404).json(notFound);

      const user = getRequestUser(req)!;
      const existing = await Exam.findById(id).lean();
      if (!existing) return void res.status(404).json(notFound);

      if (!isOwnerOrAdmin(user, existing.author)) {
        return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
      }

      const prevStatus = resolveExamStatus(existing);
      await Exam.updateOne(
        { _id: id },
        {
          $set: { status: "draft", published: false },
          $unset: { archivedAt: 1, archivedBy: 1 },
        },
      );

      if (prevStatus === "archived") {
        await writeAuditLog(req, {
          action: "TEST_RESTORED",
          target: {
            type: "test",
            id: existing._id,
            label: getExamLabel(existing.title),
          },
          meta: { prevStatus, nextStatus: "draft" },
        });
      }

      res.json({ ok: true, status: "draft", published: false });
    } catch (err) {
      next(err);
    }
  },
);

contentRouter.delete(
  "/exams/:id",
  requireRole("author", "admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) return void res.status(404).json(notFound);

      const user = getRequestUser(req)!;
      const existing = await Exam.findById(id).lean();
      if (!existing) return void res.status(404).json(notFound);

      if (!isOwnerOrAdmin(user, existing.author)) {
        return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
      }

      const hasAttempts = !!(await Attempt.exists({ exam: id }));
      const label = getExamLabel(existing.title);

      if (hasAttempts) {
        await Exam.updateOne(
          { _id: id },
          {
            $set: {
              status: "archived",
              published: false,
              archivedAt: new Date(),
              archivedBy: new Types.ObjectId(user.id),
            },
          },
        );
        await writeAuditLog(req, {
          action: "TEST_ARCHIVED",
          target: { type: "test", id: existing._id, label },
          meta: { reason: "delete_requested_with_attempts" },
        });
        return void res.json({ ok: true, archived: true });
      }

      await Exam.deleteOne({ _id: id });
      await writeAuditLog(req, {
        action: "TEST_DELETED",
        target: { type: "test", id: existing._id, label },
        meta: { previousStatus: resolveExamStatus(existing) },
      });

      res.json({ ok: true, deleted: true });
    } catch (err) {
      next(err);
    }
  },
);

// ---- categories ----
contentRouter.get(
  "/categories",
  requireAuth,
  async (_req, res) => void res.json(await listCategories()),
);

async function save(body: Record<string, unknown> | undefined, id?: string) {
  const s = (k: string) =>
    String(body?.[k] ?? "")
      .trim()
      .slice(0, 200);
  const data = {
    slug: s("slug").toLowerCase(),
    name: { az: s("nameAz"), en: s("nameEn") },
    description: { az: s("descAz"), en: s("descEn") },
    order: Number(s("order")) || 0,
  };
  if (!/^[a-z0-9-]{2,50}$/.test(data.slug) || !(data.name.az || data.name.en))
    return { status: 400, body: bad };
  try {
    if (!id) await Category.create(data);
    else if (!(await Category.findByIdAndUpdate(id, data)))
      return { status: 404, body: notFound };
  } catch (err) {
    if ((err as { code?: number }).code === 11000)
      return { status: 409, body: { error: "slug_taken" } };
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
  if (await Exam.exists({ category: id }))
    return void res.status(409).json({ error: "category_in_use" });
  await Category.deleteOne({ _id: id });
  res.json({ ok: true });
});

// ---- leaderboard ----
contentRouter.get("/leaderboard", requireAuth, async (req, res) => {
  const c = String(req.query.category ?? "");
  res.json(await getLeaderboard(isObjectId(c) ? c : undefined));
});
