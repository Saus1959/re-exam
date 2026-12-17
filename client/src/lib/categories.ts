import { serverApi } from "@/lib/server-api";
import type { CategoryInput } from "@/types";

export type CategoryDTO = CategoryInput & { id: string };

export async function listCategories(): Promise<CategoryDTO[]> {
  return (await serverApi<CategoryDTO[]>("/api/categories")) ?? [];
}
