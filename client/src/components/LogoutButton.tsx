"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client";

export default function LogoutButton() {
  const { t } = useI18n();
  const router = useRouter();

  async function logout() {
    await api("/api/auth/logout", "POST");
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={logout}
      title={t.nav.logout}
      aria-label={t.nav.logout}
      className="grid size-8.5 place-items-center rounded-lg border border-zinc-200 bg-surface text-zinc-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
    >
      <LogOut size={16} />
    </button>
  );
}
