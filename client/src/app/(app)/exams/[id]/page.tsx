import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  HelpCircle,
  ShieldAlert,
  Target,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import AttemptsTable from "@/components/AttemptsTable";
import ExamComments from "@/components/ExamComments";
import ExamSourceBadge from "@/components/ExamSourceBadge";
import StartExamButton from "@/components/StartExamButton";
import { btnGhost, cardCls, diffBadgeCls } from "@/components/ui";
import { fmt, pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { listAttemptsForUser } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getExam } from "@/lib/exams";
import { isActive } from "@/lib/utils";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const exam = await getExam(id);
  if (!exam) notFound();

  const status = exam.status ?? (exam.published ? "published" : "draft");
  const isPublished = status === "published";
  const canManage =
    user.role === "admin" ||
    (exam.author != null && String(exam.author) === user.id);
  if (!isPublished && !canManage) notFound();

  const { t, locale } = await getDict();
  const [allAttempts, categories] = await Promise.all([
    listAttemptsForUser(user.id),
    listCategories(),
  ]);
  const attempts = allAttempts.filter((a) => a.examId === id);
  const category = categories.find((c) => c.id === exam.category);

  const statusLabel =
    status === "draft"
      ? locale === "az"
        ? "Qaralama"
        : "Draft"
      : locale === "az"
        ? "Arxiv"
        : "Archived";

  return (
    <div className="space-y-8">
      <div>
        <Link href="/" className={btnGhost}>
          <ArrowLeft size={15} />
          {t.common.back}
        </Link>
      </div>

      <section className={`${cardCls} space-y-6`}>
        <div className="flex flex-wrap items-center gap-2.5">
          {category && (
            <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 font-mono text-xs text-zinc-600">
              #{pick(category.name, locale)}
            </span>
          )}
          <span className={diffBadgeCls[exam.difficulty]}>
            {t.diff[exam.difficulty as keyof typeof t.diff]}
          </span>
          <ExamSourceBadge source={exam.source} locale={locale} />
          {!isPublished && (
            <span className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-700">
              {statusLabel}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {pick(exam.title, locale)}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-zinc-500">
            {pick(exam.description, locale)}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5">
            <HelpCircle size={18} className="text-brand" />
            <div>
              <p className="font-mono text-xs text-zinc-500">
                {t.adminExams.questions}
              </p>
              <p className="font-mono text-sm font-bold tabular-nums">
                {fmt(t.home.questions, { n: exam.questions.length })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5">
            <Clock size={18} className="text-brand" />
            <div>
              <p className="font-mono text-xs text-zinc-500">
                {t.editor.duration}
              </p>
              <p className="font-mono text-sm font-bold tabular-nums">
                {fmt(t.home.minutes, { n: exam.durationMinutes })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-50/70 p-3.5">
            <Target size={18} className="text-brand" />
            <div>
              <p className="font-mono text-xs text-zinc-500">
                {t.editor.passingScore}
              </p>
              <p className="font-mono text-sm font-bold tabular-nums">
                {exam.passingScore}%
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
          <h2 className="mb-3 font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500">
            {t.exam.rules}
          </h2>
          <ul className="grid gap-2.5 text-sm text-zinc-600 sm:grid-cols-2">
            <li className="flex items-start gap-2">
              <Clock size={15} className="mt-0.5 shrink-0 text-brand" />
              <span>{fmt(t.exam.ruleTime, { n: exam.durationMinutes })}</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-brand" />
              <span>{t.exam.ruleSingle}</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert
                size={15}
                className="mt-0.5 shrink-0 text-amber-500"
              />
              <span>{t.exam.ruleLeave}</span>
            </li>
            <li className="flex items-start gap-2">
              <Award size={15} className="mt-0.5 shrink-0 text-brand" />
              <span>{fmt(t.exam.rulePass, { n: exam.passingScore })}</span>
            </li>
          </ul>
        </div>

        {isPublished && (
          <div className="pt-1">
            <StartExamButton
              examId={exam.id}
              resume={attempts.some(isActive)}
            />
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight">{t.exam.history}</h2>
        {attempts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-surface p-6 text-sm text-zinc-500">
            {t.exam.noAttempts}
          </p>
        ) : (
          <AttemptsTable attempts={attempts} locale={locale} t={t} />
        )}
      </section>

      <ExamComments
        examId={exam.id}
        locale={locale}
        isAdmin={user.role === "admin"}
        isPublished={isPublished}
      />
    </div>
  );
}
