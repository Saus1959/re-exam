import type { NextFunction, Request, Response } from "express";
import multer from "multer";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AVATAR_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new Error("INVALID_FILE_TYPE"));
    }
    cb(null, true);
  },
});

export function handleAvatarUpload(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  avatarUpload.single("avatar")(req, res, (err: unknown) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ error: "AVATAR_TOO_LARGE" });
      }
      return res.status(400).json({ error: "INVALID_UPLOAD" });
    }

    if (err instanceof Error && err.message === "INVALID_FILE_TYPE") {
      return res.status(400).json({ error: "INVALID_FILE_TYPE" });
    }

    return next(err);
  });
}
