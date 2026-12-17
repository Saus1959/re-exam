import { connectDB } from "./mongodb.ts";
import { Category } from "../models/Category.ts";

export async function listCategories() {
  await connectDB();
  const docs = await Category.find().sort({ order: 1 }).lean();
  return docs.map((c) => ({
    id: String(c._id),
    slug: c.slug,
    name: { az: c.name.az, en: c.name.en },
    description: { az: c.description.az, en: c.description.en },
    order: c.order,
  }));
}
