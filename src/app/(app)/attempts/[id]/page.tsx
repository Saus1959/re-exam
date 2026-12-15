import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  MinusCircle,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import ResultCelebration from "@/components/ResultCelebration";
import RichText from "@/components/RichText";
import TakeExam from "@/components/TakeExam";
import { btnGhost, cardCls, failPillCls, passPillCls } from "@/components/ui";
import { fmt, pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { finalizeAttempt, getAttempt } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";
import { getExam } from "@/lib/exams";
import { formatDate, isExpired } from "@/lib/utils";

export default async function AttemptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { t, locale } = await getDict();

  let attempt = await getAttempt(id);
  if (!attempt) notFound();

  const isOwner = attempt.userId === user.id;
  if (!isOwner && user.role !== "admin") notFound();

  if (isExpired(attempt)) {
    await finalizeAttempt(id, []);
    attempt = (await getAttempt(id)) ?? attempt;
  }

  const exam = await getExam(attempt.examId);
  if (!exam) notFound();

  if (attempt.status === "in_progress") {
    if (!isOwner) notFound();
    return (
      <TakeExam
        attemptId={attempt.id}
        expiresAt={attempt.expiresAt}
        title={pick(exam.title, locale)}
        questions={exam.questions.map((q) => ({
          text: pick(q.text, locale),
          options: q.options.map((o) => pick(o, locale)),
        }))}
      />
    );
  }

  const backHref = isOwner && user.role !== "admin" ? "/" : "/admin/results";

  return (
    <div className="space-y-8">
      {/* Score Summary Card */}
      <section className={`${cardCls} relative overflow-hidden`}>
        <div
          className={`absolute inset-x-0 top-0 h-1 ${attempt.passed ? "bg-brand" : "bg-red-500"}`}
        />
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <p className="font-mono text-xs text-zinc-500">
            {pick(attempt.examTitle, locale)}
          </p>
          <ResultCelebration
            percent={attempt.percent}
            passed={attempt.passed}
          />
          <div className="flex items-center gap-2">
            <span className={attempt.passed ? passPillCls : failPillCls}>
              {attempt.passed ? (
                <CheckCircle2 size={14} />
              ) : (
                <XCircle size={14} />
              )}
              {attempt.passed ? t.result.passed : t.result.failed}
            </span>
          </div>
          <p className="font-mono text-sm font-semibold tabular-nums">
            {fmt(t.result.correctOf, {
              score: attempt.score,
              total: attempt.total,
            })}
          </p>
          {attempt.finishedAt && (
            <p className="text-xs text-zinc-500">
              {fmt(t.result.finishedAt, {
                date: formatDate(attempt.finishedAt, locale),
              })}
            </p>
          )}
          <div className="pt-2">
            <Link href={backHref} className={btnGhost}>
              <ArrowLeft size={15} />
              {backHref === "/" ? t.result.back : t.result.backAdmin}
            </Link>
          </div>
        </div>
      </section>

      {/* Review */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold tracking-tight">{t.result.review}</h2>
        {exam.questions.map((q, qi) => {
          const chosen = attempt.answers[qi] ?? -1;
          const isRight = chosen === q.correctIndex;
          const explanation = pick(q.explanation ?? { en: "", az: "" }, locale);

          return (
            <article key={qi} className={`${cardCls} space-y-4`}>
              <div className="flex items-start justify-between gap-3">
                <div className="font-semibold leading-snug">
                  <span className="mr-2 font-mono text-xs text-zinc-400">
                    #{String(qi + 1).padStart(2, "0")}
                  </span>
                  <RichText text={pick(q.text, locale)} />
                </div>
                {chosen < 0 ? (
                  <MinusCircle size={18} className="shrink-0 text-amber-500" />
                ) : isRight ? (
                  <CheckCircle2 size={18} className="shrink-0 text-brand" />
                ) : (
                  <XCircle size={18} className="shrink-0 text-red-500" />
                )}
              </div>

              <ul className="space-y-2">
                {q.options.map((o, oi) => {
                  const correct = oi === q.correctIndex;
                  const wrong = oi === chosen && !correct;
                  return (
                    <li
                      key={oi}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-sm ${
                        correct
                          ? "border-emerald-300 bg-emerald-50 font-medium"
                          : wrong
                            ? "border-red-300 bg-red-50"
                            : "border-zinc-200 bg-zinc-50/40"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-zinc-500">
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <span>{pick(o, locale)}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-bold">
                        {correct && (
                          <span className="text-emerald-700">
                            {t.result.correctAnswer}
                          </span>
                        )}
                        {oi === chosen && (
                          <span className="ml-2 text-zinc-500">
                            ({t.result.yourAnswer})
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {explanation && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-sm">
                  <p className="mb-1 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-brand">
                    <Lightbulb size={14} />
                    {t.result.explanation}
                  </p>
                  <div className="text-zinc-600">
                    <RichText text={explanation} />
                  </div>
                </div>
              )}
              {chosen < 0 && (
                <p className="font-mono text-xs text-amber-600">
                  {t.result.notAnswered}
                </p>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
