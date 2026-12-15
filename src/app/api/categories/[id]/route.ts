import { NextResponse } from "next/server";
import { guard, jsonError } from "@/lib/api";
import { saveCategory } from "@/lib/category-api";
import { connectDB } from "@/lib/mongodb";
import { isObjectId } from "@/lib/utils";
import { Category } from "@/models/Category";
import { Exam } from "@/models/Exam";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, { params }: Ctx) {
  const g = await guard("admin");
  if (g.error) return g.error;
  const { id } = await params;
  return isObjectId(id) ? saveCategory(req, id) : jsonError("not_found", 404);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const g = await guard("admin");
  if (g.error) return g.error;
  const { id } = await params;
  if (!isObjectId(id)) return jsonError("not_found", 404);
  await connectDB();
  if (await Exam.exists({ category: id })) return jsonError("category_in_use", 409);
  await Category.deleteOne({ _id: id });
  return NextResponse.json({ ok: true });
}
