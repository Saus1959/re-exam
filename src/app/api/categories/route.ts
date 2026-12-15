import { guard } from "@/lib/api";
import { saveCategory } from "@/lib/category-api";

export async function POST(req: Request) {
  const g = await guard("admin");
  return g.error ?? saveCategory(req);
}
