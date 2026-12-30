"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ExamSourceBadge from "@/components/ExamSourceBadge";
import { btnGhost, btnPrimary, cardCls } from "@/components/ui";
import { pick } from "@/i18n";
import {
  extractArray,
  formatForumDate,
  getForumErrorMessage,
  readForumErrorCode,
  type ForumLocale,
} from "@/lib/forum-client";
import type { ExamStatus, MyExamDTO } from "@/types/forum";

interface MyExamsClientProps {
  locale: ForumLocale;
  isAdmin: boolean;
  editorBasePath?: string;
}

type FilterTab = "all" | ExamStatus;

const COPY = {
  en: {
    eyebrow: "// exams.mine()",
    title: "My Exams",
    subtitle: "Manage drafts, published exams, and archived versions.",
    newExam: "New exam",
    tabs: {
      all: "All",
      draft: "Draft",
      published: "Published",
      archived: "Archived",
    },
    empty: "No exams in this status yet.",
    questions: "Questions",
    attempts: "Attempts",
    updated: "Updated",
    open: "Open",
    edit: "Edit",
    history: "History",
    publish: "Publish",
    archive: "Archive",
    restore: "Restore",
    confirmArchive: "Archive?",
    yes: "Yes",
    no: "No",
  },
  az: {
    eyebrow: "// exams.mine()",
    title: "Mənim testlərim",
    subtitle: "Qaralamaları, dərc edilmiş və arxiv testləri idarə edin.",
    newExam: "Yeni test",
    tabs: {
      all: "Hamısı",
      draft: "Qaralama",
      published: "Dərc edilmiş",
      archived: "Arxiv",
    },
    empty: "Bu statusda hələ test yoxdur.",
    questions: "Suallar",
    attempts: "Cəhdlər",
    updated: "Yenilənib",
    open: "Aç",
    edit: "Düzəliş",
    history: "Tarixçə",
    publish: "Dərc et",
    archive: "Arxivlə",
    restore: "Bərpa et",
    confirmArchive: "Arxivlənsin?",
    yes: "Bəli",
    no: "Xeyr",
  },
};

function resolveStatus(exam: MyExamDTO): ExamStatus {
  if (exam.status) return exam.status;
  return exam.published ? "published" : "draft";
}

export default function MyExamsClient({
  locale,
  isAdmin,
  editorBasePath = "/admin/exams",
}: MyExamsClientProps) {
  const copy = COPY[locale];
  const [exams, setExams] = useState<MyExamDTO[]>([]);
  const [tab, setTab] = useState<FilterTab>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/exams/mine", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const json = await res.json();
      setExams(extractArray<MyExamDTO>(json, ["items", "exams"]));
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  async function updateStatus(examId: string, nextStatus: ExamStatus) {
    setBusyId(examId);
    setError(null);
    try {
      const res = await fetch(`/api/exams/${examId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          published: nextStatus === "published",
        }),
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      setExams((prev) =>
        prev.map((item) =>
          item.id === examId
            ? {
                ...item,
                status: nextStatus,
                published: nextStatus === "published",
              }
            : item,
        ),
      );
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setBusyId(null);
    }
  }

  async function handleArchive(examId: string) {
    setBusyId(examId);
    setError(null);
    try {
      const res = await fetch(`/api/exams/${examId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        archived?: boolean;
      };
      setConfirmArchiveId(null);
      if (json.archived) {
        setExams((prev) =>
          prev.map((item) =>
            item.id === examId
              ? { ...item, status: "archived", published: false }
              : item,
          ),
        );
      } else {
        setExams((prev) => prev.filter((item) => item.id !== examId));
      }
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setBusyId(null);
    }
  }

  const counts = {
    all: exams.length,
    draft: exams.filter((e) => resolveStatus(e) === "draft").length,
    published: exams.filter((e) => resolveStatus(e) === "published").length,
    archived: exams.filter((e) => resolveStatus(e) === "archived").length,
  };

  const shown =
    tab === "all" ? exams : exams.filter((e) => resolveStatus(e) === tab);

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

        <Link href={`${editorBasePath}/new`} className={btnPrimary}>
          {copy.newExam}
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["all", "draft", "published", "archived"] as FilterTab[]).map(
          (key) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-brand bg-brand text-white"
                    : "border-zinc-200 bg-surface text-zinc-600 hover:border-zinc-300 hover:text-navy"
                }`}
              >
                <span>{copy.tabs[key]}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                    active
                      ? "bg-black/15 text-current"
                      : "bg-zinc-100 text-zinc-500"
                  }`}
                >
                  {counts[key]}
                </span>
              </button>
            );
          },
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          <div className="h-28 animate-pulse rounded-xl bg-zinc-200/60" />
          <div className="h-28 animate-pulse rounded-xl bg-zinc-200/50" />
        </div>
      ) : shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-surface p-10 text-center text-sm text-zinc-500">
          {copy.empty}
        </p>
      ) : (
        <div className="space-y-3">
          {shown.map((exam) => {
            const status = resolveStatus(exam);
            const busy = busyId === exam.id;

            return (
              <article
                key={exam.id}
                className={`${cardCls} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ExamSourceBadge source={exam.source} locale={locale} />
                    <span
                      className={
                        status === "published"
                          ? "rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-medium text-emerald-700"
                          : status === "draft"
                            ? "rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-xs font-medium text-amber-700"
                            : "rounded-md border border-zinc-200 bg-zinc-100 px-2 py-0.5 font-mono text-xs font-medium text-zinc-600"
                      }
                    >
                      {copy.tabs[status]}
                    </span>
                  </div>

                  <h2 className="truncate text-base font-bold text-navy">
                    {pick(exam.title, locale)}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-zinc-500 tabular-nums">
                    <span>
                      {copy.questions}: {exam.questionCount}
                    </span>
                    <span>
                      {copy.attempts}: {exam.attemptCount}
                    </span>
                    <span>
                      {copy.updated}: {formatForumDate(exam.updatedAt, locale)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/exams/${exam.id}`} className={btnGhost}>
                    {copy.open}
                  </Link>
                  <Link
                    href={`${editorBasePath}/${exam.id}`}
                    className={btnGhost}
                  >
                    {copy.edit}
                  </Link>
                  {isAdmin && (
                    <Link
                      href={`/admin/audit-logs?targetType=test&targetId=${exam.id}`}
                      className={btnGhost}
                    >
                      {copy.history}
                    </Link>
                  )}

                  {status === "draft" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void updateStatus(exam.id, "published")}
                      className={`${btnPrimary} disabled:opacity-40`}
                    >
                      {copy.publish}
                    </button>
                  )}

                  {status === "archived" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void updateStatus(exam.id, "draft")}
                      className={`${btnGhost} disabled:opacity-40`}
                    >
                      {copy.restore}
                    </button>
                  )}

                  {status !== "archived" &&
                    (confirmArchiveId === exam.id ? (
                      <span className="flex items-center gap-1.5 text-xs font-medium">
                        <span className="text-zinc-500">
                          {copy.confirmArchive}
                        </span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleArchive(exam.id)}
                          className="font-semibold text-red-600 hover:text-red-700 disabled:opacity-40"
                        >
                          {copy.yes}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmArchiveId(null)}
                          className="text-zinc-500 hover:text-navy"
                        >
                          {copy.no}
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmArchiveId(exam.id)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
                      >
                        {copy.archive}
                      </button>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
