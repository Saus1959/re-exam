import { serverApi } from "@/lib/server-api";
import { isObjectId } from "@/lib/utils";
import type { AttemptDTO, AttemptWithUser } from "@/types";

export const getAttempt = (id: string) => (isObjectId(id) ? serverApi<AttemptDTO>(`/api/attempts/${id}`) : Promise.resolve(null));

/** The server identifies the user from the session cookie. */
export async function listAttemptsForUser(_userId: string): Promise<AttemptDTO[]> {
  return (await serverApi<AttemptDTO[]>("/api/attempts/mine")) ?? [];
}

export async function listRecentAttempts(limit: number): Promise<AttemptWithUser[]> {
  return (await serverApi<AttemptWithUser[]>(`/api/attempts?limit=${limit}`)) ?? [];
}

export async function finalizeAttempt(attemptId: string, answers: unknown[]): Promise<void> {
  await serverApi(`/api/attempts/${attemptId}/submit`, { method: "POST", data: { answers } });
}
