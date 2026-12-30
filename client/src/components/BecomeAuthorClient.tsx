"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { btnPrimary, cardCls, inputCls } from "@/components/ui";
import {
  formatForumDate,
  getForumErrorMessage,
  readForumErrorCode,
  safeExternalUrl,
  type ForumLocale,
} from "@/lib/forum-client";
import type { MyAuthorApplicationResponse, Role } from "@/types/forum";

interface BecomeAuthorClientProps {
  locale: ForumLocale;
  userRole: Role;
}

const COPY = {
  en: {
    eyebrow: "// author.apply()",
    title: "Become an author",
    subtitle: "Verified users can apply to create and publish community exams.",
    alreadyAuthorTitle: "You already have publishing access",
    alreadyAuthorDesc: "Open your workspace to create and manage exams.",
    goMyExams: "Go to My Exams",
    pendingTitle: "Application under review",
    pendingDesc: "An administrator will review your request soon.",
    approvedTitle: "Application approved",
    approvedDesc: "You can now create and publish community exams.",
    rejectedTitle: "Previous application rejected",
    rejectReason: "Reason",
    cooldown: (date: string) => `You can apply again after ${date}.`,
    topicsLabel: "Topics (comma-separated)",
    topicsPlaceholder: "JavaScript, React, TypeScript",
    bioLabel: "About your experience",
    bioPlaceholder:
      "Describe what topics you know well and what tests you plan to write...",
    portfolioLabel: "Portfolio or GitHub URL (optional)",
    portfolioPlaceholder: "https://github.com/...",
    submit: "Submit application",
    submitting: "Submitting...",
    submittedAt: "Submitted",
    topicsHeading: "Topics",
    bioHeading: "Bio",
    portfolioHeading: "Portfolio",
    success: "Application submitted successfully.",
    topicsRequired: "Enter at least one topic.",
    bioRequired: "Please describe your experience.",
  },
  az: {
    eyebrow: "// author.apply()",
    title: "Müəllif ol",
    subtitle:
      "Təsdiqlənmiş istifadəçilər icma testləri yaratmaq və dərc etmək üçün müraciət edə bilər.",
    alreadyAuthorTitle: "Artıq müəllif hüququnuz var",
    alreadyAuthorDesc:
      "Testlərinizi yaratmaq və idarə etmək üçün bölməyə keçin.",
    goMyExams: "Testlərimə keç",
    pendingTitle: "Müraciətiniz nəzərdən keçirilir",
    pendingDesc: "Administrator tezliklə müraciətinizə baxacaq.",
    approvedTitle: "Müraciətiniz təsdiqləndi",
    approvedDesc: "Artıq icma testləri yaradıb dərc edə bilərsiniz.",
    rejectedTitle: "Əvvəlki müraciət rədd edildi",
    rejectReason: "Səbəb",
    cooldown: (date: string) => `Yenidən müraciət tarixi: ${date}.`,
    topicsLabel: "Mövzular (vergüllə ayırın)",
    topicsPlaceholder: "JavaScript, React, TypeScript",
    bioLabel: "Təcrübəniz haqqında",
    bioPlaceholder:
      "Hansı mövzuları bildiyinizi və necə testlər yazacağınızı qeyd edin...",
    portfolioLabel: "Portfolio və ya GitHub linki (istəyə bağlı)",
    portfolioPlaceholder: "https://github.com/...",
    submit: "Müraciət göndər",
    submitting: "Göndərilir...",
    submittedAt: "Göndərilib",
    topicsHeading: "Mövzular",
    bioHeading: "Haqqında",
    portfolioHeading: "Portfolio",
    success: "Müraciətiniz uğurla göndərildi.",
    topicsRequired: "Ən azı bir mövzu daxil edin.",
    bioRequired: "Zəhmət olmasa təcrübənizi qeyd edin.",
  },
};

export default function BecomeAuthorClient({
  locale,
  userRole,
}: BecomeAuthorClientProps) {
  const copy = COPY[locale];
  const [data, setData] = useState<MyAuthorApplicationResponse | null>(null);
  const [loading, setLoading] = useState(userRole === "user");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [topicsRaw, setTopicsRaw] = useState("");
  const [bio, setBio] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/author-applications/me", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      const json = (await res.json()) as MyAuthorApplicationResponse;
      setData(json);
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    if (userRole === "user") {
      void loadStatus();
    }
  }, [userRole, loadStatus]);

  if (userRole === "author" || userRole === "admin") {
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
        <div className={`${cardCls} space-y-4`}>
          <h2 className="text-lg font-bold">{copy.alreadyAuthorTitle}</h2>
          <p className="text-sm text-zinc-600">{copy.alreadyAuthorDesc}</p>
          <Link href="/my-exams" className={btnPrimary}>
            {copy.goMyExams}
          </Link>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const topics = Array.from(
      new Set(
        topicsRaw
          .split(/[,\n]+/)
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    );
    const trimmedBio = bio.trim();
    const trimmedPortfolio = portfolioUrl.trim();

    if (topics.length === 0) {
      setError(copy.topicsRequired);
      return;
    }
    if (!trimmedBio) {
      setError(copy.bioRequired);
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/author-applications", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topics,
          bio: trimmedBio,
          portfolioUrl: trimmedPortfolio,
        }),
      });
      if (!res.ok) {
        const code = await readForumErrorCode(res);
        setError(getForumErrorMessage(code, locale));
        return;
      }
      setSuccess(copy.success);
      setTopicsRaw("");
      setBio("");
      setPortfolioUrl("");
      await loadStatus();
    } catch {
      setError(getForumErrorMessage("DEFAULT", locale));
    } finally {
      setSubmitting(false);
    }
  }

  const app = data?.application ?? null;
  const cooldownActive =
    Boolean(data?.cooldownUntil) &&
    new Date(data!.cooldownUntil!).getTime() > Date.now();
  const canApply = data ? data.canApply && !cooldownActive : false;
  const portfolioHref = safeExternalUrl(app?.portfolioUrl);

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-200 pb-5">
        <p className="font-mono text-xs font-semibold text-brand">
          {copy.eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {copy.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">{copy.subtitle}</p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl bg-zinc-200/60" />
      ) : (
        <>
          {app && (
            <section className={`${cardCls} space-y-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold">
                  {app.status === "pending"
                    ? copy.pendingTitle
                    : app.status === "approved"
                      ? copy.approvedTitle
                      : copy.rejectedTitle}
                </h2>
                <span
                  className={
                    app.status === "pending"
                      ? "rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-700"
                      : app.status === "approved"
                        ? "rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-700"
                        : "rounded-md border border-red-200 bg-red-50 px-2.5 py-0.5 font-mono text-xs font-medium text-red-700"
                  }
                >
                  {app.status}
                </span>
              </div>

              {app.status === "pending" && (
                <p className="text-sm text-zinc-600">{copy.pendingDesc}</p>
              )}

              {app.status === "approved" && (
                <div className="space-y-3">
                  <p className="text-sm text-zinc-600">{copy.approvedDesc}</p>
                  <Link href="/my-exams" className={btnPrimary}>
                    {copy.goMyExams}
                  </Link>
                </div>
              )}

              {app.status === "rejected" && (
                <div className="space-y-2 rounded-lg border border-red-200 bg-red-50/70 p-3.5 text-sm text-red-700">
                  {app.rejectReason && (
                    <p>
                      <span className="font-semibold">
                        {copy.rejectReason}:
                      </span>{" "}
                      {app.rejectReason}
                    </p>
                  )}
                  {cooldownActive && data?.cooldownUntil && (
                    <p className="font-mono text-xs">
                      {copy.cooldown(
                        formatForumDate(data.cooldownUntil, locale),
                      )}
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-3 border-t border-zinc-100 pt-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="font-mono text-xs text-zinc-500">
                    {copy.topicsHeading}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {app.topics.map((topic) => (
                      <span
                        key={topic}
                        className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs text-zinc-700"
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="font-mono text-xs text-zinc-500">
                    {copy.submittedAt}
                  </p>
                  <p className="mt-1 font-mono text-xs text-zinc-700">
                    {formatForumDate(app.createdAt, locale)}
                  </p>
                </div>
              </div>

              <div className="text-sm">
                <p className="font-mono text-xs text-zinc-500">
                  {copy.bioHeading}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-zinc-700">
                  {app.bio}
                </p>
              </div>

              {portfolioHref && (
                <div className="text-sm">
                  <p className="font-mono text-xs text-zinc-500">
                    {copy.portfolioHeading}
                  </p>
                  <a
                    href={portfolioHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block break-all text-brand hover:underline"
                  >
                    {portfolioHref}
                  </a>
                </div>
              )}
            </section>
          )}

          {canApply && (
            <form onSubmit={handleSubmit} className={`${cardCls} space-y-4`}>
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-navy">
                  {copy.topicsLabel}
                </label>
                <input
                  value={topicsRaw}
                  onChange={(e) => setTopicsRaw(e.target.value)}
                  placeholder={copy.topicsPlaceholder}
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-navy">
                  {copy.bioLabel}
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={4}
                  placeholder={copy.bioPlaceholder}
                  className={`${inputCls} resize-y`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-navy">
                  {copy.portfolioLabel}
                </label>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder={copy.portfolioPlaceholder}
                  className={inputCls}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`${btnPrimary} disabled:opacity-40`}
              >
                {submitting ? copy.submitting : copy.submit}
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
