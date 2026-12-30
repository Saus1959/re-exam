"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  getForumErrorMessage,
  readForumErrorCode,
  type ForumLocale,
} from "@/lib/forum-client";

interface RevokeAuthorButtonProps {
  userId: string;
  locale: ForumLocale;
}

export default function RevokeAuthorButton({
  userId,
  locale,
}: RevokeAuthorButtonProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const label = locale === "az" ? "Müəllifliyi ləğv et" : "Revoke author";
  const confirmText = locale === "az" ? "Əminsiniz?" : "Confirm?";
  const yesText = locale === "az" ? "Bəli" : "Yes";
  const noText = locale === "az" ? "Xeyr" : "No";

  async function handleRevoke() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/revoke-author`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      setConfirming(false);
      router.refresh();
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      {confirming ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
          <span className="text-zinc-500">{confirmText}</span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRevoke()}
            className="font-semibold text-red-600 hover:text-red-700 disabled:opacity-40"
          >
            {yesText}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="text-zinc-500 hover:text-navy"
          >
            {noText}
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
        >
          {label}
        </button>
      )}
      {error && <span className="text-[11px] text-red-600">{error}</span>}
    </div>
  );
}
