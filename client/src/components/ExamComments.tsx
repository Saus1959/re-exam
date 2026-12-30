"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { btnGhost, btnPrimary, cardCls, inputCls } from "@/components/ui";
import {
  formatForumDate,
  getForumErrorMessage,
  readForumErrorCode,
  type ForumLocale,
} from "@/lib/forum-client";
import type { CommentDTO, CommentsResponse } from "@/types/forum";

interface ExamCommentsProps {
  examId: string;
  locale: ForumLocale;
  isAdmin?: boolean;
  isPublished?: boolean;
}

const MAX_LENGTH = 1000;

const COPY = {
  en: {
    title: "Comments",
    unlimited: "Unlimited",
    remaining: (left: number, limit: number) => `${left} / ${limit} left`,
    placeholder: "Share feedback, tips, or notes about this exam...",
    send: "Post comment",
    sending: "Posting...",
    notPublished: "Comments are available only on published exams.",
    limitReached: (limit: number) =>
      `You reached the ${limit}-comment limit for this exam. Delete one to post again.`,
    empty: "No comments yet. Be the first to share a note.",
    examAuthor: "Exam author",
    admin: "Admin",
    edited: "edited",
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    confirmDelete: "Delete?",
    yes: "Yes",
    no: "No",
  },
  az: {
    title: "Şərhlər",
    unlimited: "Limitsiz",
    remaining: (left: number, limit: number) => `Qalan: ${left} / ${limit}`,
    placeholder: "Bu test haqqında fikrinizi və ya məsləhətinizi yazın...",
    send: "Göndər",
    sending: "Göndərilir...",
    notPublished: "Şərhlər yalnız dərc edilmiş testlərdə mümkündür.",
    limitReached: (limit: number) =>
      `Bu test üçün ${limit} şərh limitinə çatdınız. Yenisini yazmaq üçün birini silin.`,
    empty: "Hələ şərh yoxdur. İlk qeydi siz yazın.",
    examAuthor: "Testin müəllifi",
    admin: "Admin",
    edited: "düzəliş edilib",
    edit: "Düzəliş",
    save: "Yadda saxla",
    cancel: "Ləğv et",
    delete: "Sil",
    confirmDelete: "Silinsin?",
    yes: "Bəli",
    no: "Xeyr",
  },
};

export default function ExamComments({
  examId,
  locale,
  isAdmin = false,
  isPublished = true,
}: ExamCommentsProps) {
  const copy = COPY[locale];
  const [items, setItems] = useState<CommentDTO[]>([]);
  const [limit, setLimit] = useState<number | null>(2);
  const [isUnlimited, setIsUnlimited] = useState(false);
  const [myCount, setMyCount] = useState(0);
  const [myCommentsLeft, setMyCommentsLeft] = useState<number | null>(2);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/exams/${examId}/comments`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const data = (await res.json()) as CommentsResponse;
      setItems(data.items);
      setLimit(data.limit);
      setIsUnlimited(data.isUnlimited);
      setMyCount(data.myCount);
      setMyCommentsLeft(data.myCommentsLeft);
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setLoading(false);
    }
  }, [examId, locale]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const canPost =
    isPublished &&
    (isUnlimited || (myCommentsLeft !== null && myCommentsLeft > 0));

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting || !canPost) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/exams/${examId}/comments`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const data = (await res.json()) as {
        comment: CommentDTO;
        limit: number | null;
        isUnlimited: boolean;
        myCount: number;
        myCommentsLeft: number | null;
      };
      setItems((prev) => [data.comment, ...prev]);
      setLimit(data.limit);
      setIsUnlimited(data.isUnlimited);
      setMyCount(data.myCount);
      setMyCommentsLeft(data.myCommentsLeft);
      setText("");
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(comment: CommentDTO) {
    setEditingId(comment.id);
    setEditingText(comment.text);
    setConfirmDeleteId(null);
    setError(null);
  }

  async function handleSaveEdit(commentId: string) {
    const trimmed = editingText.trim();
    if (!trimmed || savingId) return;

    setSavingId(commentId);
    setError(null);
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const updated = (await res.json()) as {
        id: string;
        text: string;
        isEdited: boolean;
        editedAt: string | null;
      };
      setItems((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                text: updated.text,
                isEdited: updated.isEdited,
                editedAt: updated.editedAt,
              }
            : item,
        ),
      );
      setEditingId(null);
      setEditingText("");
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(comment: CommentDTO) {
    if (deletingId) return;

    setDeletingId(comment.id);
    setError(null);
    try {
      const res = await fetch(`/api/comments/${comment.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== comment.id));
      setConfirmDeleteId(null);
      if (editingId === comment.id) {
        setEditingId(null);
        setEditingText("");
      }
      if (comment.isMine && !isUnlimited) {
        const nextCount = Math.max(0, myCount - 1);
        setMyCount(nextCount);
        setMyCommentsLeft(
          limit !== null
            ? Math.min(limit, Math.max(0, limit - nextCount))
            : null,
        );
      }
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className={`${cardCls} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight">
          {copy.title}{" "}
          <span className="font-mono text-sm font-normal text-zinc-500">
            ({items.length})
          </span>
        </h2>

        {!loading && (
          <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-xs font-medium text-zinc-600 tabular-nums">
            {isUnlimited
              ? copy.unlimited
              : copy.remaining(myCommentsLeft ?? 0, limit ?? 2)}
          </span>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      {!isPublished ? (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50/70 px-3.5 py-3 text-sm text-zinc-600">
          {copy.notPublished}
        </p>
      ) : canPost ? (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_LENGTH}
            rows={3}
            placeholder={copy.placeholder}
            className={`${inputCls} resize-y`}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              {text.length} / {MAX_LENGTH}
            </span>
            <button
              type="submit"
              disabled={submitting || text.trim().length === 0}
              className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-40`}
            >
              {submitting ? copy.sending : copy.send}
            </button>
          </div>
        </form>
      ) : (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
          {copy.limitReached(limit ?? 2)}
        </p>
      )}

      {loading ? (
        <div className="space-y-2.5">
          <div className="h-20 animate-pulse rounded-lg bg-zinc-200/60" />
          <div className="h-20 animate-pulse rounded-lg bg-zinc-200/50" />
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50/50 py-6 text-center text-sm text-zinc-500">
          {copy.empty}
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((comment) => {
            const isEditing = editingId === comment.id;
            const canDelete = comment.isMine || isAdmin;
            const isConfirming = confirmDeleteId === comment.id;

            return (
              <li
                key={comment.id}
                className="rounded-lg border border-zinc-200 bg-zinc-50/40 p-3.5"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-navy">
                      {comment.author.name}
                    </span>
                    {comment.isExamAuthor && (
                      <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700">
                        {copy.examAuthor}
                      </span>
                    )}
                    {comment.author.role === "admin" && (
                      <span className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700">
                        {copy.admin}
                      </span>
                    )}
                    <span className="font-mono text-xs text-zinc-500">
                      {formatForumDate(comment.createdAt, locale)}
                      {comment.isEdited ? ` · ${copy.edited}` : ""}
                    </span>
                  </div>

                  {(comment.isMine || canDelete) && !isEditing && (
                    <div className="flex items-center gap-2.5 text-xs font-medium">
                      {comment.isMine && (
                        <button
                          type="button"
                          onClick={() => startEdit(comment)}
                          className="text-zinc-600 transition-colors hover:text-navy"
                        >
                          {copy.edit}
                        </button>
                      )}
                      {canDelete &&
                        (isConfirming ? (
                          <span className="flex items-center gap-1.5">
                            <span className="text-zinc-500">
                              {copy.confirmDelete}
                            </span>
                            <button
                              type="button"
                              disabled={deletingId === comment.id}
                              onClick={() => void handleDelete(comment)}
                              className="font-semibold text-red-600 hover:text-red-700 disabled:opacity-40"
                            >
                              {copy.yes}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-zinc-500 hover:text-navy"
                            >
                              {copy.no}
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(comment.id)}
                            className="text-red-600 transition-colors hover:text-red-700"
                          >
                            {copy.delete}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      maxLength={MAX_LENGTH}
                      rows={3}
                      className={`${inputCls} resize-y`}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditingText("");
                        }}
                        className={btnGhost}
                      >
                        {copy.cancel}
                      </button>
                      <button
                        type="button"
                        disabled={
                          savingId === comment.id ||
                          editingText.trim().length === 0
                        }
                        onClick={() => void handleSaveEdit(comment.id)}
                        className={`${btnPrimary} disabled:opacity-40`}
                      >
                        {copy.save}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-700">
                    {comment.text}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
