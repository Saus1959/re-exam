"use client";

import { ChevronLeft, ChevronRight, Clock, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import RichText from "@/components/RichText";
import { btnGhost, btnPrimary, cardCls } from "@/components/ui";
import { errorText, fmt } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client";

interface Props {
  attemptId: string;
  expiresAt: string;
  title: string;
  questions: { text: string; options: string[] }[];
}

function formatTime(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 28 : -28,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -28 : 28,
    opacity: 0,
  }),
};

export default function TakeExam({
  attemptId,
  expiresAt,
  title,
  questions,
}: Props) {
  const { t } = useI18n();
  const router = useRouter();
  const [answers, setAnswers] = useState<number[]>(() =>
    questions.map(() => -1),
  );
  const [[index, direction], setPage] = useState<[number, number]>([0, 0]);
  const [now, setNow] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sent = useRef(false);

  const goTo = (nextIndex: number) => {
    if (nextIndex === index || nextIndex < 0 || nextIndex >= questions.length)
      return;
    setPage([nextIndex, nextIndex > index ? 1 : -1]);
  };

  const submit = useCallback(async () => {
    if (sent.current) return;
    sent.current = true;
    setSubmitting(true);
    setError(null);
    const res = await api(`/api/attempts/${attemptId}/submit`, "POST", {
      answers,
    });
    if (!res.ok) {
      sent.current = false;
      setSubmitting(false);
      setError(errorText(t, res.error));
      return;
    }
    router.refresh();
  }, [answers, attemptId, router, t]);

  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);

  useEffect(() => {
    const deadline = new Date(expiresAt).getTime();
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= deadline) void submitRef.current();
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const remaining = Math.max(0, new Date(expiresAt).getTime() - now);
  const answeredCount = answers.filter((a) => a >= 0).length;
  const progressPct = questions.length
    ? Math.round((answeredCount / questions.length) * 100)
    : 0;
  const question = questions[index];

  function choose(optionIndex: number) {
    setAnswers((prev) => prev.map((a, i) => (i === index ? optionIndex : a)));
  }

  function finish() {
    const missing = questions.length - answeredCount;
    if (missing > 0 && !window.confirm(fmt(t.take.unanswered, { n: missing })))
      return;
    void submit();
  }

  return (
    <div className="space-y-4">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200">
        <motion.div
          className="h-full rounded-full bg-brand"
          initial={{ width: 0 }}
          animate={{ width: `${progressPct}%` }}
          transition={{ type: "spring", stiffness: 260, damping: 26 }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <section className={`${cardCls} overflow-hidden`}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4">
            <div>
              <p className="font-mono text-xs text-zinc-500">{title}</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-brand">
                {fmt(t.take.question, {
                  current: index + 1,
                  total: questions.length,
                })}
              </p>
            </div>
            <div
              className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2 ${
                remaining < 60_000
                  ? "border-red-300 bg-red-50 text-red-600"
                  : "border-zinc-200 bg-zinc-50"
              }`}
            >
              <Clock
                size={16}
                className={
                  remaining < 60_000
                    ? "animate-pulse text-red-600"
                    : "text-zinc-400"
                }
              />
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  {t.take.timeLeft}
                </p>
                <p
                  className="font-mono text-base font-bold tabular-nums leading-tight"
                  suppressHydrationWarning
                >
                  {formatTime(remaining)}
                </p>
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={index}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <div className="mb-6 text-lg font-semibold leading-relaxed sm:text-xl">
                <RichText text={question.text} />
              </div>

              <div className="space-y-2.5" role="radiogroup">
                {question.options.map((option, i) => {
                  const selected = answers[index] === i;
                  return (
                    <motion.button
                      key={i}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => choose(i)}
                      disabled={submitting}
                      whileHover={{ x: 3 }}
                      whileTap={{ scale: 0.99 }}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 32,
                      }}
                      className={`relative flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition-colors ${
                        selected
                          ? "border-brand bg-brand-soft font-medium shadow-2xs"
                          : "border-zinc-200 bg-surface hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                    >
                      <span
                        className={`grid size-7 shrink-0 place-items-center rounded-md font-mono text-xs font-bold transition-colors ${
                          selected
                            ? "bg-brand text-white dark:text-zinc-950"
                            : "border border-zinc-200 bg-zinc-100 text-zinc-600"
                        }`}
                      >
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="leading-snug">{option}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-zinc-100 pt-5">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0 || submitting}
              className={btnGhost}
            >
              <ChevronLeft size={16} />
              {t.take.prev}
            </button>
            {index < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                disabled={submitting}
                className={btnPrimary}
              >
                {t.take.next}
                <ChevronRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                disabled={submitting}
                className={btnPrimary}
              >
                <Send size={15} />
                {submitting ? t.take.submitting : t.take.finish}
              </button>
            )}
          </div>
          {error && (
            <p className="mt-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600">
              {error}
            </p>
          )}
        </section>

        <aside className={`${cardCls} h-fit space-y-4`}>
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {t.take.questions}
            </h3>
            <p className="mt-1 font-mono text-xs text-zinc-500 tabular-nums">
              {fmt(t.take.answered, {
                n: answeredCount,
                total: questions.length,
              })}
            </p>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((_, i) => (
              <motion.button
                key={i}
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => goTo(i)}
                disabled={submitting}
                aria-current={i === index}
                className={`aspect-square rounded-lg font-mono text-xs font-bold tabular-nums transition ${
                  i === index
                    ? "bg-brand text-white dark:text-zinc-950 ring-2 ring-brand/30"
                    : answers[i] >= 0
                      ? "border border-emerald-300/70 bg-emerald-50 text-emerald-700"
                      : "border border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100"
                }`}
              >
                {i + 1}
              </motion.button>
            ))}
          </div>

          <button
            type="button"
            onClick={finish}
            disabled={submitting}
            className={`${btnGhost} w-full`}
          >
            {submitting ? t.take.submitting : t.take.finish}
          </button>
        </aside>
      </div>
    </div>
  );
}
