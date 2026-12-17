import mongoose, { Schema, type Model } from "mongoose";
import { LocalizedSchema } from "./shared.ts";
import type { CategoryInput } from "../types/index.ts";

const CategorySchema = new Schema<CategoryInput>({
  slug: { type: String, required: true, unique: true },
  name: { type: LocalizedSchema, required: true },
  description: { type: LocalizedSchema, default: () => ({ en: "", az: "" }) },
  order: { type: Number, default: 0 },
});

export const Category: Model<CategoryInput> =
  (mongoose.models.Category as Model<CategoryInput>) || mongoose.model<CategoryInput>("Category", CategorySchema);
