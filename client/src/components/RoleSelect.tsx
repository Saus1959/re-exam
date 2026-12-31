"use client";

import { useRouter } from "next/navigation";
import { errorText } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client";
import type { Role } from "@/types";

export default function RoleSelect({
  userId,
  role,
}: {
  userId: string;
  role: Role;
}) {
  const { t } = useI18n();
  const router = useRouter();

  async function change(next: string) {
    const res = await api(`/api/users/${userId}`, "PATCH", { role: next });
    if (!res.ok) window.alert(errorText(t));
    router.refresh();
  }

  return (
    <select
      value={role}
      onChange={(e) => change(e.target.value)}
      className="rounded-lg border border-zinc-300 bg-surface px-2 py-1"
    >
      <option value="user">{t.roles.user}</option>
      <option value="admin">{t.roles.admin}</option>
      <option value="author">{t.roles.author}</option>
    </select>
  );
}
