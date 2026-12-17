import { serverApi } from "@/lib/server-api";

export interface LeaderboardRow {
  id: string;
  place: number;
  name: string;
  tests: number;
  average: number;
  accuracy: number;
  points: number;
}

export async function getLeaderboard(category?: string): Promise<LeaderboardRow[]> {
  return (await serverApi<LeaderboardRow[]>(`/api/leaderboard${category ? `?category=${category}` : ""}`)) ?? [];
}
