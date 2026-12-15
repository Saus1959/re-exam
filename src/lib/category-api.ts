import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { connectDB } from "@/lib/mongodb";
import { Category } from "@/models/Category";

export async function saveCategory(req: Request, id?: string) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const s = (k: string) => String(b?.[k] ?? "").trim().slice(0, 200);
  const data = {
    slug: s("slug").toLowerCase(),
    name: { az: s("nameAz"), en: s("nameEn") },
    description: { az: s("descAz"), en: s("descEn") },
    order: Number(s("order")) || 0,
  };
  if (!/^[a-z0-9-]{2,50}$/.test(data.slug) || !(data.name.az || data.name.en)) return jsonError("invalid_input", 400);
  await connectDB();
  try {
    if (!id) await Category.create(data);
    else if (!(await Category.findByIdAndUpdate(id, data))) return jsonError("not_found", 404);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return jsonError("slug_taken", 409);
    throw err;
  }
  return NextResponse.json({ ok: true });
}
