"use client";

import { useCallback, useEffect, useState } from "react";
import { btnGhost, btnPrimary, cardCls, inputCls } from "@/components/ui";
import {
  extractArray,
  formatForumDate,
  getForumErrorMessage,
  readForumErrorCode,
  safeExternalUrl,
  type ForumLocale,
} from "@/lib/forum-client";
import type {
  AdminAuthorApplicationDTO,
  ApplicationStatus,
} from "@/types/forum";

interface AdminApplicationsClientProps {
  locale: ForumLocale;
}

const COPY = {
  en: {
    eyebrow: "// admin.applications()",
    title: "Author Applications",
    tabs: {
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
    },
    empty: "No applications in this status.",
    verified: "Verified",
    unverified: "Unverified",
    topics: "Topics",
    bio: "Bio",
    portfolio: "Portfolio",
    reason: "Reject reason",
    reasonPlaceholder: "Explain why the application is rejected...",
    approve: "Approve",
    reject: "Reject",
    confirmReject: "Confirm reject",
    cancel: "Cancel",
    reviewedBy: "Reviewed by",
  },
  az: {
    eyebrow: "// admin.applications()",
    title: "Müəllif müraciətləri",
    tabs: {
      pending: "Gözləyən",
      approved: "Təsdiqlənmiş",
      rejected: "Rədd edilmiş",
    },
    empty: "Bu statusda müraciət yoxdur.",
    verified: "Təsdiqlənib",
    unverified: "Təsdiqlənməyib",
    topics: "Mövzular",
    bio: "Haqqında",
    portfolio: "Portfolio",
    reason: "Rədd səbəbi",
    reasonPlaceholder: "Rədd səbəbini qeyd edin...",
    approve: "Təsdiqlə",
    reject: "Rədd et",
    confirmReject: "Rəddi təsdiqlə",
    cancel: "Ləğv et",
    reviewedBy: "Baxdı",
  },
};

export default function AdminApplicationsClient({
  locale,
}: AdminApplicationsClientProps) {
  const copy = COPY[locale];
  const [status, setStatus] = useState<ApplicationStatus>("pending");
  const [items, setItems] = useState<AdminAuthorApplicationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/author-applications?status=${status}`,
        { credentials: "include", cache: "no-store" },
      );
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const json = await res.json();
      setItems(
        extractArray<AdminAuthorApplicationDTO>(json, [
          "items",
          "applications",
        ]),
      );
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setLoading(false);
    }
  }, [status, locale]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  async function handleApprove(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/author-applications/${id}/approve`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(id: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/author-applications/${id}/reject`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      setRejectingId(null);
      setRejectReason("");
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-5">
        <p className="font-mono text-xs font-semibold text-brand">
          {copy.eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {copy.title}
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["pending", "approved", "rejected"] as ApplicationStatus[]).map(
          (key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setStatus(key);
                setRejectingId(null);
                setRejectReason("");
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                status === key
                  ? "border-brand bg-brand text-white"
                  : "border-zinc-200 bg-surface text-zinc-600 hover:border-zinc-300 hover:text-navy"
              }`}
            >
              {copy.tabs[key]}
            </button>
          ),
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-36 animate-pulse rounded-xl bg-zinc-200/60" />
          <div className="h-36 animate-pulse rounded-xl bg-zinc-200/50" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-surface p-10 text-center text-sm text-zinc-500">
          {copy.empty}
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((app) => {
            const portfolioHref = safeExternalUrl(app.portfolioUrl);
            const busy = busyId === app.id;
            const isRejecting = rejectingId === app.id;

            return (
              <article key={app.id} className={`${cardCls} space-y-4`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-navy">
                        {app.user.name}
                      </h2>
                      <span
                        className={
                          app.user.emailVerified
                            ? "rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700"
                            : "rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-700"
                        }
                      >
                        {app.user.emailVerified
                          ? copy.verified
                          : copy.unverified}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-zinc-500">
                      {app.user.email} ·{" "}
                      {formatForumDate(app.createdAt, locale)}
                    </p>
                  </div>

                  {status === "pending" && !isRejecting && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleApprove(app.id)}
                        className={`${btnPrimary} disabled:opacity-40`}
                      >
                        {copy.approve}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setRejectingId(app.id);
                          setRejectReason("");
                        }}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
                      >
                        {copy.reject}
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {app.topics.map((topic) => (
                    <span
                      key={topic}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs text-zinc-700"
                    >
                      {topic}
                    </span>
                  ))}
                </div>

                <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700">
                  {app.bio}
                </p>

                {portfolioHref && (
                  <a
                    href={portfolioHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block break-all text-sm text-brand hover:underline"
                  >
                    {portfolioHref}
                  </a>
                )}

                {app.rejectReason && (
                  <p className="rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-sm text-red-700">
                    <span className="font-semibold">{copy.reason}:</span>{" "}
                    {app.rejectReason}
                  </p>
                )}

                {app.reviewedBy && (
                  <p className="font-mono text-xs text-zinc-500">
                    {copy.reviewedBy}: {app.reviewedBy.name} ·{" "}
                    {formatForumDate(app.reviewedAt, locale)}
                  </p>
                )}

                {isRejecting && (
                  <div className="space-y-2 border-t border-zinc-100 pt-3">
                    <input
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder={copy.reasonPlaceholder}
                      className={inputCls}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(null);
                          setRejectReason("");
                        }}
                        className={btnGhost}
                      >
                        {copy.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReject(app.id)}
                        className="rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                      >
                        {copy.confirmReject}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
