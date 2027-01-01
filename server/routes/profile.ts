import { Router, type Request, type Response } from "express";
import { requireAuth } from "../middleware/auth.ts";
import { handleAvatarUpload } from "../middleware/uploadAvatar.ts";
import { User } from "../models/User.ts";
import sharp from "sharp";
import {
  deleteAvatarFromCloudinary,
  uploadAvatarBuffer,
} from "../lib/cloudinary.ts";

const profileRouter = Router();
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

profileRouter.post(
  "/avatar",
  requireAuth,
  handleAvatarUpload,
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    const userId = req.user!.id;
    const user = await User.findById(userId).select("profilePicturePublicId");
    if (!user) {
      return res.status(404).json({ error: "USER_NOT_FOUND" });
    }

    // 1. Проверяем реальный формат файла по байтам (защита от подменённого mimetype)
    //    и сжимаем до 256x256 WebP (sharp автоматически убирает EXIF)
    let processed: Buffer;

    try {
      const image = sharp(req.file.buffer, { limitInputPixels: 40_000_000 });
      const meta = await image.metadata();

      if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) {
        return res.status(400).json({ error: "INVALID_FILE_TYPE" });
      }

      processed = await image
        .rotate()
        .resize(256, 256, { fit: "cover", position: "center" })
        .webp({ quality: 82 })
        .toBuffer();
    } catch (err) {
      return res.status(400).json({ error: "INVALID_IMAGE" });
    }

    // 2. Загружаем новый файл в Cloudinary
    const oldPublicId = user.profilePicturePublicId ?? null;
    let uploaded: { url: string; publicId: string };
    try {
      uploaded = await uploadAvatarBuffer(processed, userId);
    } catch (err) {
      req.log?.error({ err }, "Cloudinary avatar upload failed");
      return res.status(502).json({ error: "UPLOAD_FAILED" });
    }

    // 3. Сохраняем ссылку в MongoDB; при сбое чистим новый файл в облаке
    try {
      user.profilePicture = uploaded.url;
      user.profilePicturePublicId = uploaded.publicId;
      await user.save();
    } catch (err) {
      await deleteAvatarFromCloudinary(uploaded.publicId).catch(() => {});
      req.log?.error({ err }, "Failed to save avatar to user");
      return res.status(500).json({ error: "DB_SAVE_FAILED" });
    }

    // 4. Удаляем старый файл только после успешного сохранения нового
    if (oldPublicId && oldPublicId !== uploaded.publicId) {
      deleteAvatarFromCloudinary(oldPublicId).catch((err) => {
        req.log?.warn({ err, oldPublicId }, "Failed to delete old avatar");
      });
    }
    return res.json({ profilePicture: uploaded.url });
  },
);

profileRouter.delete(
  "/avatar",
  requireAuth,
  async (req: Request, res: Response) => {
    const userId = req.user!.id;
    const user = await User.findById(userId).select(
      "profilePicture profilePicturePublicId",
    );
    if (!user) {
      return res.status(404).json({ error: "USER_NOT_FOUND" });
    }

    const oldPublicId = user.profilePicturePublicId ?? null;
    user.profilePicture = null;
    user.profilePicturePublicId = null;
    await user.save();

    if (oldPublicId) {
      deleteAvatarFromCloudinary(oldPublicId).catch((err) => {
        req.log?.warn({ err, oldPublicId }, "Failed to delete avatar on reset");
      });
    }

    return res.json({ profilePicture: null });
  },
);

export default profileRouter;
