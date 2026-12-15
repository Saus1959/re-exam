import { NextResponse } from "next/server";
import { guard, jsonError } from "@/lib/api";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { isObjectId } from "@/lib/utils";
import { Attempt } from "@/models/Attempt";

type Ctx = { params: Promise<{ id: string }> };

/** Admin only. Admins cannot change or delete their own account here. */
async function target({ params }: Ctx) {
  const g = await guard("admin");
  if (g.error) return { error: g.error };
  const { id } = await params;
  if (!isObjectId(id)) return { error: jsonError("not_found", 404) };
  if (id === g.user.id) return { error: jsonError("forbidden", 403) };
  await connectDB();
  return { id };
}

export async function PATCH(req: Request, ctx: Ctx) {
  const x = await target(ctx);
  if (x.error) return x.error;
  const body = (await req.json().catch(() => null)) as { role?: unknown } | null;
  const role = body?.role;
  if (role !== "admin" && role !== "user") return jsonError("invalid_input", 400);
  const res = await User.updateOne({ _id: x.id }, { role });
  return res.matchedCount ? NextResponse.json({ ok: true }) : jsonError("not_found", 404);
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const x = await target(ctx);
  if (x.error) return x.error;
  await User.deleteOne({ _id: x.id });
  await Attempt.deleteMany({ user: x.id });
  return NextResponse.json({ ok: true });
}
