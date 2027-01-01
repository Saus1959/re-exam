import { redirect } from "next/navigation";
import { serverApi } from "@/lib/server-api";
import type { Role } from "@/types";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  profilePicture?: string | null;
}

export const getCurrentUser = () => serverApi<SessionUser>("/api/me");

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}
