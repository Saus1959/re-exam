"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { btnGhost, btnPrimary, cardCls, inputCls } from "@/components/ui";
import {
  extractArray,
  formatForumDate,
  getForumErrorMessage,
  readForumErrorCode,
  type ForumLocale,
} from "@/lib/forum-client";
import type { AuditLogDTO, AuditLogPage } from "@/types/forum";

interface AdminAuditLogsClientProps {
  locale: ForumLocale;
  initialTargetType?: string;
  initialTargetId?: string;
  initialAction?: string;
}

const COPY = {
  en: {
    eyebrow: "// admin.auditLogs()",
    title: "Audit Log",
    subtitle: "Append-only activity history linked to Pino requestId.",
    allTypes: "All targets",
    actionPlaceholder: "Action (e.g. APPLICATION_APPROVED)",
    targetIdPlaceholder: "Target ID",
    apply: "Apply",
    reset: "Reset",
    empty: "No audit records found.",
    prev: "Previous",
    next: "Next",
    pageLabel: (page: number, total: number) => `Page ${page} / ${total}`,
    totalLabel: (total: number) => `${total} records`,
    copyId: "Copy ID",
    copied: "Copied",
    meta: "Details",
  },
  az: {
    eyebrow: "// admin.auditLogs()",
    title: "Fəaliyyət jurnalı",
    subtitle: "Pino requestId ilə əlaqəli dəyişməz əməliyyat tarixçəsi.",
    allTypes: "Bütün hədəflər",
    actionPlaceholder: "Əməliyyat (məs. APPLICATION_APPROVED)",
    targetIdPlaceholder: "Hədəf ID",
    apply: "Tətbiq et",
    reset: "Sıfırla",
    empty: "Jurnal qeydi tapılmadı.",
    prev: "Əvvəlki",
    next: "Növbəti",
    pageLabel: (page: number, total: number) => `Səhifə ${page} / ${total}`,
    totalLabel: (total: number) => `${total} qeyd`,
    copyId: "ID kopyala",
    copied: "Kopyalandı",
    meta: "Təfərrüatlar",
  },
};

export default function AdminAuditLogsClient({
  locale,
  initialTargetType = "",
  initialTargetId = "",
  initialAction = "",
}: AdminAuditLogsClientProps) {
  const copy = COPY[locale];
  const [targetType, setTargetType] = useState(initialTargetType);
  const [targetId, setTargetId] = useState(initialTargetId);
  const [action, setAction] = useState(initialAction);

  const [applied, setApplied] = useState({
    targetType: initialTargetType,
    targetId: initialTargetId,
    action: initialAction,
  });

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (applied.targetType) params.set("targetType", applied.targetType);
      if (applied.targetId) params.set("targetId", applied.targetId);
      if (applied.action) params.set("action", applied.action);

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const json = (await res.json()) as Partial<AuditLogPage>;
      const list = extractArray<AuditLogDTO>(json, ["items", "logs"]);
      setItems(list);
      setTotal(typeof json.total === "number" ? json.total : list.length);
      setTotalPages(
        typeof json.totalPages === "number" && json.totalPages > 0
          ? json.totalPages
          : 1,
      );
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setLoading(false);
    }
  }, [page, applied, locale]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  function handleApply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPage(1);
    setApplied({
      targetType: targetType.trim(),
      targetId: targetId.trim(),
      action: action.trim(),
    });
  }

  function handleReset() {
    setTargetType("");
    setTargetId("");
    setAction("");
    setPage(1);
    setApplied({ targetType: "", targetId: "", action: "" });
  }

  async function handleCopyRequestId(requestId: string) {
    try {
      await navigator.clipboard.writeText(requestId);
      setCopiedId(requestId);
      setTimeout(() => {
        setCopiedId((prev) => (prev === requestId ? null : prev));
      }, 1500);
    } catch {
      return;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <p className="font-mono text-xs font-semibold text-brand">
            {copy.eyebrow}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {copy.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{copy.subtitle}</p>
        </div>
        <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 font-mono text-xs text-zinc-600 tabular-nums">
          {copy.totalLabel(total)}
        </span>
      </div>

      <form
        onSubmit={handleApply}
        className="flex flex-wrap items-center gap-2"
      >
        <select
          value={targetType}
          onChange={(e) => setTargetType(e.target.value)}
          className={`${inputCls} sm:max-w-44`}
        >
          <option value="">{copy.allTypes}</option>
          <option value="application">application</option>
          <option value="test">test</option>
          <option value="user">user</option>
          <option value="comment">comment</option>
        </select>
        <input
          value={action}
          onChange={(e) => setAction(e.target.value)}
          placeholder={copy.actionPlaceholder}
          className={`${inputCls} sm:max-w-64`}
        />
        <input
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          placeholder={copy.targetIdPlaceholder}
          className={`${inputCls} sm:max-w-56`}
        />
        <button type="submit" className={btnPrimary}>
          {copy.apply}
        </button>
        <button type="button" onClick={handleReset} className={btnGhost}>
          {copy.reset}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-2.5">
          <div className="h-24 animate-pulse rounded-xl bg-zinc-200/60" />
          <div className="h-24 animate-pulse rounded-xl bg-zinc-200/50" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-surface p-10 text-center text-sm text-zinc-500">
          {copy.empty}
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((log) => (
            <article key={log._id} className={`${cardCls} space-y-2.5`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700">
                    {log.action}
                  </span>
                  <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs text-zinc-600">
                    {log.target.type}: {log.target.label || log.target.id}
                  </span>
                </div>
                <span className="font-mono text-xs text-zinc-500 tabular-nums">
                  {formatForumDate(log.createdAt, locale)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
                <span className="font-mono">
                  {log.actor.name} ({log.actor.role}) · {log.actor.email}
                </span>
                {log.requestId && (
                  <button
                    type="button"
                    onClick={() => void handleCopyRequestId(log.requestId)}
                    className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-600 hover:text-navy"
                  >
                    {copiedId === log.requestId
                      ? copy.copied
                      : `${copy.copyId}: ${log.requestId.slice(0, 8)}...`}
                  </button>
                )}
              </div>

              {log.meta && Object.keys(log.meta).length > 0 && (
                <details className="text-xs">
                  <summary className="cursor-pointer font-mono text-zinc-500 hover:text-navy">
                    {copy.meta}
                  </summary>
                  <pre className="mt-2 overflow-x-auto rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] text-zinc-700">
                    {JSON.stringify(log.meta, null, 2)}
                  </pre>
                </details>
              )}
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-zinc-200 pt-4">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className={`${btnGhost} disabled:opacity-40`}
          >
            {copy.prev}
          </button>
          <span className="font-mono text-xs text-zinc-500 tabular-nums">
            {copy.pageLabel(page, totalPages)}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className={`${btnGhost} disabled:opacity-40`}
          >
            {copy.next}
          </button>
        </div>
      )}
    </div>
  );
}
