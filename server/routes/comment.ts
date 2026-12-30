import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { Types } from "mongoose";
import { AppError } from "../lib/AppError.ts";
import { writeAuditLog } from "../lib/audit.ts";
import { isObjectId } from "../lib/utils.ts";
import {
  getRequestUser,
  isOwnerOrAdmin,
  requireAuth,
} from "../middleware/requireRole.ts";
import { Comment } from "../models/Comment.ts";
import { EXAM_STATUSES, Exam, type ExamStatus } from "../models/Exam.ts";
import { User } from "../models/User.ts";

export const commentsRouter = Router();

const MAX_COMMENTS_PER_USER = 2;
const MAX_COMMENT_LENGTH = 1000;

const commentLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        "TOO_MANY_REQUESTS",
        "Too many comments posted, please try again later",
      ),
    );
  },
});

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

function getExamLabel(title?: { en?: string; az?: string }): string {
  const az = String(title?.az ?? "").trim();
  const en = String(title?.en ?? "").trim();
  return az || en || "Untitled";
}

commentsRouter.get(
  "/exams/:id/comments",
  requireAuth,
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) {
        return next(new AppError(404, "NOT_FOUND", "Exam not found"));
      }

      const user = getRequestUser(req)!;
      const exam = await Exam.findById(id)
        .select("author status published")
        .lean();

      if (!exam) {
        return next(new AppError(404, "NOT_FOUND", "Exam not found"));
      }

      const canManage = isOwnerOrAdmin(user, exam.author);
      const status = resolveExamStatus(exam);
      if (status !== "published" && !canManage) {
        return next(new AppError(404, "NOT_FOUND", "Exam not found"));
      }

      const [docs, myCount] = await Promise.all([
        Comment.find({ exam: id }).sort({ createdAt: -1 }).limit(200).lean(),
        Comment.countDocuments({ exam: id, author: user.id }),
      ]);

      const authorIds = [...new Set(docs.map((d) => String(d.author)))];
      const authors = authorIds.length
        ? await User.find({ _id: { $in: authorIds } })
            .select("name role")
            .lean()
        : [];
      const authorMap = new Map(authors.map((a) => [String(a._id), a]));

      const examAuthorId = exam.author ? String(exam.author) : null;

      const items = docs.map((d) => {
        const authorId = String(d.author);
        const authorInfo = authorMap.get(authorId);
        return {
          id: String(d._id),
          text: d.text,
          author: {
            id: authorId,
            name: authorInfo?.name ?? "Deleted user",
            role: authorInfo?.role ?? "user",
          },
          isExamAuthor: examAuthorId !== null && authorId === examAuthorId,
          isMine: authorId === user.id,
          isEdited: d.isEdited,
          editedAt: d.editedAt ?? null,
          createdAt: d.createdAt,
        };
      });

      res.json({
        items,
        limit: canManage ? null : MAX_COMMENTS_PER_USER,
        isUnlimited: canManage,
        myCount,
        myCommentsLeft: canManage
          ? null
          : Math.max(0, MAX_COMMENTS_PER_USER - myCount),
      });
    } catch (err) {
      next(err);
    }
  },
);

commentsRouter.post(
  "/exams/:id/comments",
  requireAuth,
  commentLimiter,
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) {
        return next(new AppError(404, "NOT_FOUND", "Exam not found"));
      }

      const user = getRequestUser(req)!;
      const text = String(req.body?.text ?? "").trim();

      if (text.length < 1 || text.length > MAX_COMMENT_LENGTH) {
        return next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            `Comment must be between 1 and ${MAX_COMMENT_LENGTH} characters`,
          ),
        );
      }

      const exam = await Exam.findById(id)
        .select("author status published")
        .lean();

      if (!exam) {
        return next(new AppError(404, "NOT_FOUND", "Exam not found"));
      }

      const canManage = isOwnerOrAdmin(user, exam.author);
      const status = resolveExamStatus(exam);
      if (status !== "published") {
        return next(
          canManage
            ? new AppError(
                403,
                "TEST_NOT_PUBLISHED",
                "Comments are available only on published exams",
              )
            : new AppError(404, "NOT_FOUND", "Exam not found"),
        );
      }

      const existingCount = await Comment.countDocuments({
        exam: id,
        author: user.id,
      });

      if (!canManage && existingCount >= MAX_COMMENTS_PER_USER) {
        return next(
          new AppError(
            409,
            "COMMENT_LIMIT_REACHED",
            `You can post up to ${MAX_COMMENTS_PER_USER} comments per exam`,
          ),
        );
      }

      const created = await Comment.create({
        exam: new Types.ObjectId(id),
        author: new Types.ObjectId(user.id),
        text,
      });

      const newCount = existingCount + 1;
      const examAuthorId = exam.author ? String(exam.author) : null;

      res.status(201).json({
        comment: {
          id: String(created._id),
          text: created.text,
          author: {
            id: user.id,
            name: user.name,
            role: user.role,
          },
          isExamAuthor: examAuthorId !== null && user.id === examAuthorId,
          isMine: true,
          isEdited: false,
          editedAt: null,
          createdAt: created.createdAt,
        },
        limit: canManage ? null : MAX_COMMENTS_PER_USER,
        isUnlimited: canManage,
        myCount: newCount,
        myCommentsLeft: canManage
          ? null
          : Math.max(0, MAX_COMMENTS_PER_USER - newCount),
      });
    } catch (err) {
      next(err);
    }
  },
);

commentsRouter.patch("/comments/:id", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!isObjectId(id)) {
      return next(new AppError(404, "NOT_FOUND", "Comment not found"));
    }

    const user = getRequestUser(req)!;
    const text = String(req.body?.text ?? "").trim();

    if (text.length < 1 || text.length > MAX_COMMENT_LENGTH) {
      return next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          `Comment must be between 1 and ${MAX_COMMENT_LENGTH} characters`,
        ),
      );
    }

    const existing = await Comment.findById(id).lean();
    if (!existing) {
      return next(new AppError(404, "NOT_FOUND", "Comment not found"));
    }

    if (String(existing.author) !== user.id) {
      return next(
        new AppError(403, "FORBIDDEN", "You can edit only your own comments"),
      );
    }

    if (existing.text === text) {
      return void res.json({
        id: String(existing._id),
        text: existing.text,
        isEdited: existing.isEdited,
        editedAt: existing.editedAt ?? null,
      });
    }

    const editedAt = new Date();
    await Comment.updateOne(
      { _id: id },
      { $set: { text, isEdited: true, editedAt } },
    );

    res.json({
      id: String(existing._id),
      text,
      isEdited: true,
      editedAt,
    });
  } catch (err) {
    next(err);
  }
});

commentsRouter.delete("/comments/:id", requireAuth, async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (!isObjectId(id)) {
      return next(new AppError(404, "NOT_FOUND", "Comment not found"));
    }

    const user = getRequestUser(req)!;
    const existing = await Comment.findById(id).lean();
    if (!existing) {
      return next(new AppError(404, "NOT_FOUND", "Comment not found"));
    }

    const isCommentOwner = String(existing.author) === user.id;
    const isAdmin = user.role === "admin";
    if (!isCommentOwner && !isAdmin) {
      return next(new AppError(403, "FORBIDDEN", "Insufficient permissions"));
    }

    await Comment.deleteOne({ _id: id });

    if (isAdmin && !isCommentOwner) {
      const exam = await Exam.findById(existing.exam).select("title").lean();
      await writeAuditLog(req, {
        action: "COMMENT_DELETED_BY_ADMIN",
        target: {
          type: "comment",
          id: existing._id,
          label: getExamLabel(exam?.title),
        },
        meta: {
          examId: String(existing.exam),
          commentAuthorId: String(existing.author),
          textPreview: existing.text.slice(0, 120),
        },
      });
    }

    res.json({ ok: true, deleted: true });
  } catch (err) {
    next(err);
  }
});
