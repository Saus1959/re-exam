import { serverApi } from "@/lib/server-api";
import type { AttemptDTO, UserDTO } from "@/types";

export async function getAdminOverview() {
  return (await serverApi<{ exams: number; users: number; attempts: number; passRate: number }>("/api/admin/overview")) ?? { exams: 0, users: 0, attempts: 0, passRate: 0 };
}

export function summarize(attempts: AttemptDTO[]) {
  const finished = attempts.filter((a) => a.status === "finished");
  const passed = finished.filter((a) => a.passed).length;
  const average = finished.length
    ? Math.round(finished.reduce((sum, a) => sum + a.percent, 0) / finished.length)
    : 0;
  const best = finished.reduce((max, a) => Math.max(max, a.percent), 0);
  return { count: finished.length, passed, average, best };
}

export async function listUsers(): Promise<UserDTO[]> {
  return (await serverApi<UserDTO[]>("/api/users")) ?? [];
}
