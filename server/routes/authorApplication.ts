import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { Types } from "mongoose";
import { AppError } from "../lib/AppError.ts";
import { writeAuditLog } from "../lib/audit.ts";
import { isObjectId } from "../lib/utils.ts";
import {
  getRequestUser,
  requireAuth,
  requireRole,
} from "../middleware/requireRole.ts";
import {
  APPLICATION_STATUSES,
  AuthorApplication,
  type ApplicationStatus,
} from "../models/AuthorApplication.ts";
import { User } from "../models/User.ts";

export const authorApplicationsRouter = Router();

const COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

const applicationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        "TOO_MANY_REQUESTS",
        "Too many applications submitted, please try again later",
      ),
    );
  },
});

function parseTopics(raw: unknown): string[] {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(",")
      : [];

  return list
    .map((item) =>
      String(item ?? "")
        .trim()
        .slice(0, 60),
    )
    .filter((item) => item.length > 0)
    .slice(0, 10);
}

function normalizePortfolioUrl(raw: unknown): string | null {
  const value = String(raw ?? "").trim();
  if (!value) return "";
  if (value.length > 300) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

authorApplicationsRouter.get(
  "/author-applications/me",
  requireAuth,
  async (req, res, next) => {
    try {
      const user = getRequestUser(req)!;
      const latest = await AuthorApplication.findOne({ user: user.id })
        .sort({ createdAt: -1 })
        .lean();

      let cooldownUntil: string | null = null;
      if (latest?.status === "rejected") {
        const baseTime = (latest.reviewedAt ?? latest.updatedAt).getTime();
        const unlockAt = baseTime + COOLDOWN_MS;
        if (unlockAt > Date.now()) {
          cooldownUntil = new Date(unlockAt).toISOString();
        }
      }

      const canApply =
        user.role === "user" &&
        latest?.status !== "pending" &&
        cooldownUntil === null;

      res.json({
        application: latest
          ? {
              id: String(latest._id),
              topics: latest.topics,
              bio: latest.bio,
              portfolioUrl: latest.portfolioUrl,
              status: latest.status,
              rejectReason: latest.rejectReason,
              reviewedAt: latest.reviewedAt ?? null,
              createdAt: latest.createdAt,
            }
          : null,
        canApply,
        cooldownUntil,
      });
    } catch (err) {
      next(err);
    }
  },
);

authorApplicationsRouter.post(
  "/author-applications",
  requireAuth,
  applicationLimiter,
  async (req, res, next) => {
    try {
      const user = getRequestUser(req)!;

      if (user.role !== "user") {
        return next(
          new AppError(
            409,
            "ALREADY_AUTHOR",
            "You already have author or admin permissions",
          ),
        );
      }

      const dbUser = await User.findById(user.id)
        .select("emailVerified role")
        .lean();
      if (!dbUser) {
        return next(new AppError(401, "UNAUTHORIZED", "User not found"));
      }
      if (!dbUser.emailVerified) {
        return next(
          new AppError(
            403,
            "EMAIL_NOT_VERIFIED",
            "Please verify your email before applying",
          ),
        );
      }

      const topics = parseTopics(req.body?.topics);
      const bio = String(req.body?.bio ?? "").trim();
      const portfolioUrl = normalizePortfolioUrl(req.body?.portfolioUrl);

      if (topics.length < 1) {
        return next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            "Please specify at least one topic",
          ),
        );
      }
      if (bio.length < 10 || bio.length > 1000) {
        return next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            "Bio must be between 10 and 1000 characters",
          ),
        );
      }
      if (portfolioUrl === null) {
        return next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            "Portfolio URL must start with http:// or https://",
          ),
        );
      }

      const pendingExists = await AuthorApplication.exists({
        user: user.id,
        status: "pending",
      });
      if (pendingExists) {
        return next(
          new AppError(
            409,
            "APPLICATION_PENDING",
            "You already have a pending application",
          ),
        );
      }

      const lastRejected = await AuthorApplication.findOne({
        user: user.id,
        status: "rejected",
      })
        .sort({ reviewedAt: -1, updatedAt: -1 })
        .lean();

      if (lastRejected) {
        const baseTime = (
          lastRejected.reviewedAt ?? lastRejected.updatedAt
        ).getTime();
        const unlockAt = baseTime + COOLDOWN_MS;
        if (unlockAt > Date.now()) {
          return next(
            new AppError(
              429,
              "APPLICATION_COOLDOWN",
              "Please wait before submitting another application",
              { retryAt: new Date(unlockAt).toISOString() },
            ),
          );
        }
      }

      let created;
      try {
        created = await AuthorApplication.create({
          user: new Types.ObjectId(user.id),
          topics,
          bio,
          portfolioUrl,
          status: "pending",
        });
      } catch (err) {
        if ((err as { code?: number }).code === 11000) {
          return next(
            new AppError(
              409,
              "APPLICATION_PENDING",
              "You already have a pending application",
            ),
          );
        }
        throw err;
      }

      await writeAuditLog(req, {
        action: "APPLICATION_SUBMITTED",
        target: {
          type: "application",
          id: created._id,
          label: user.email,
        },
        meta: { topics },
      });

      res.status(201).json({ id: String(created._id), status: created.status });
    } catch (err) {
      next(err);
    }
  },
);

authorApplicationsRouter.get(
  "/admin/author-applications",
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const filter: Record<string, unknown> = {};
      const status = String(req.query.status ?? "").trim();

      if (status) {
        if (!APPLICATION_STATUSES.includes(status as ApplicationStatus)) {
          return next(
            new AppError(400, "VALIDATION_ERROR", "Invalid status filter"),
          );
        }
        filter.status = status;
      }

      const items = await AuthorApplication.find(filter)
        .sort({ createdAt: -1 })
        .limit(100)
        .populate("user", "name email emailVerified role")
        .populate("reviewedBy", "name email")
        .lean();

      res.json(
        items.map((item) => ({
          id: String(item._id),
          user: item.user,
          topics: item.topics,
          bio: item.bio,
          portfolioUrl: item.portfolioUrl,
          status: item.status,
          rejectReason: item.rejectReason,
          reviewedBy: item.reviewedBy ?? null,
          reviewedAt: item.reviewedAt ?? null,
          createdAt: item.createdAt,
        })),
      );
    } catch (err) {
      next(err);
    }
  },
);

authorApplicationsRouter.post(
  "/admin/author-applications/:id/approve",
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid application id"));
      }

      const admin = getRequestUser(req)!;
      const existing = await AuthorApplication.findById(id).lean();
      if (!existing) {
        return next(new AppError(404, "NOT_FOUND", "Application not found"));
      }
      if (existing.status !== "pending") {
        return next(
          new AppError(
            409,
            "APPLICATION_ALREADY_REVIEWED",
            "Application has already been reviewed",
          ),
        );
      }

      const applicant = await User.findById(existing.user)
        .select("name email role")
        .lean();
      if (!applicant) {
        return next(new AppError(404, "NOT_FOUND", "Applicant user not found"));
      }

      const updatedApp = await AuthorApplication.findOneAndUpdate(
        { _id: id, status: "pending" },
        {
          $set: {
            status: "approved",
            reviewedBy: new Types.ObjectId(admin.id),
            reviewedAt: new Date(),
            rejectReason: "",
          },
        },
        { new: true },
      ).lean();

      if (!updatedApp) {
        return next(
          new AppError(
            409,
            "APPLICATION_ALREADY_REVIEWED",
            "Application has already been reviewed",
          ),
        );
      }

      const promoted = await User.findOneAndUpdate(
        { _id: existing.user, role: "user" },
        { $set: { role: "author" } },
        { new: true },
      ).lean();

      await writeAuditLog(req, {
        action: "APPLICATION_APPROVED",
        target: {
          type: "application",
          id: updatedApp._id,
          label: applicant.email,
        },
        meta: {
          applicantUserId: String(applicant._id),
          applicantName: applicant.name,
          roleUpdated: Boolean(promoted),
        },
      });

      res.json({
        ok: true,
        status: "approved",
        roleUpdated: Boolean(promoted),
      });
    } catch (err) {
      next(err);
    }
  },
);

authorApplicationsRouter.post(
  "/admin/author-applications/:id/reject",
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid application id"));
      }

      const reason = String(req.body?.reason ?? "").trim();
      if (reason.length < 3 || reason.length > 500) {
        return next(
          new AppError(
            400,
            "VALIDATION_ERROR",
            "Reject reason must be between 3 and 500 characters",
          ),
        );
      }

      const admin = getRequestUser(req)!;
      const updatedApp = await AuthorApplication.findOneAndUpdate(
        { _id: id, status: "pending" },
        {
          $set: {
            status: "rejected",
            reviewedBy: new Types.ObjectId(admin.id),
            reviewedAt: new Date(),
            rejectReason: reason,
          },
        },
        { new: true },
      ).lean();

      if (!updatedApp) {
        const exists = await AuthorApplication.exists({ _id: id });
        if (!exists) {
          return next(new AppError(404, "NOT_FOUND", "Application not found"));
        }
        return next(
          new AppError(
            409,
            "APPLICATION_ALREADY_REVIEWED",
            "Application has already been reviewed",
          ),
        );
      }

      const applicant = await User.findById(updatedApp.user)
        .select("name email")
        .lean();

      await writeAuditLog(req, {
        action: "APPLICATION_REJECTED",
        target: {
          type: "application",
          id: updatedApp._id,
          label: applicant?.email ?? String(updatedApp.user),
        },
        meta: {
          applicantUserId: String(updatedApp.user),
          reason,
        },
      });

      res.json({ ok: true, status: "rejected" });
    } catch (err) {
      next(err);
    }
  },
);

authorApplicationsRouter.post(
  "/admin/users/:id/revoke-author",
  requireRole("admin"),
  async (req, res, next) => {
    try {
      const id = String(req.params.id);
      if (!isObjectId(id)) {
        return next(new AppError(400, "INVALID_ID", "Invalid user id"));
      }

      const updated = await User.findOneAndUpdate(
        { _id: id, role: "author" },
        { $set: { role: "user" } },
        { new: true },
      )
        .select("name email role")
        .lean();

      if (!updated) {
        const exists = await User.findById(id).select("role").lean();
        if (!exists) {
          return next(new AppError(404, "NOT_FOUND", "User not found"));
        }
        return next(
          new AppError(
            409,
            "USER_NOT_AUTHOR",
            "User does not have author role",
          ),
        );
      }

      const reason = String(req.body?.reason ?? "")
        .trim()
        .slice(0, 300);

      await writeAuditLog(req, {
        action: "ROLE_REVOKED",
        target: {
          type: "user",
          id: updated._id,
          label: updated.email,
        },
        meta: {
          previousRole: "author",
          newRole: "user",
          reason,
        },
      });

      res.json({ ok: true, role: updated.role });
    } catch (err) {
      next(err);
    }
  },
);
