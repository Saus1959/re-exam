import { connection } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { Category } from "@/models/Category";

export async function listCategories() {
  await connection();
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
