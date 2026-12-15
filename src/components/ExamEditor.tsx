"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ChangeEvent } from "react";
import {
  btnDanger,
  btnGhost,
  btnPrimary,
  cardCls,
  inputCls,
} from "@/components/ui";
import { DIFFICULTIES, type Difficulty } from "@/types";
import { errorText, fmt, pick } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { api } from "@/lib/client";
import type { ExamInput, Localized, QuestionInput } from "@/types";
import { parseExamFile } from "@/lib/examImport";
import ImportButton from "./ui/importBtn";

const noopSubscribe = () => () => {};
const emptyL = (): Localized => ({ en: "", az: "" });
const emptyQuestion = (): QuestionInput => ({
  text: emptyL(),
  options: [emptyL(), emptyL()],
  correctIndex: 0,
});
const isBlankQuestion = (q: QuestionInput) =>
  !q.text.en && !q.text.az && q.options.every((o) => !o.en && !o.az);
const blankExam = (): ExamInput => ({
  title: emptyL(),
  description: emptyL(),
  category: "",
  difficulty: "medium",
  durationMinutes: 30,
  passingScore: 60,
  published: false,
  questions: [emptyQuestion()],
});

function LField({
  value,
  onChange,
  label,
  multiline,
}: {
  value: Localized;
  onChange: (v: Localized) => void;
  label: string;
  multiline?: boolean;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {(["en", "az"] as const).map((l) => {
        const common = {
          value: value[l],
          placeholder: `${label} (${l.toUpperCase()})`,
          "aria-label": `${label} (${l.toUpperCase()})`,
          className: inputCls,
          onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            onChange({ ...value, [l]: e.target.value }),
        };
        return multiline ? (
          <textarea key={l} rows={2} {...common} />
        ) : (
          <input key={l} {...common} />
        );
      })}
    </div>
  );
}

export default function ExamEditor({
  examId,
  initial,
  categories,
}: {
  categories: { id: string; name: Localized }[];
  examId?: string;
  initial?: ExamInput;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState<ExamInput>(initial ?? blankExam());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const move = (i: number, d: number) => {
    setCollapsed(new Set());
    setForm((f) => {
      const qs = [...f.questions];
      [qs[i], qs[i + d]] = [qs[i + d], qs[i]];
      return { ...f, questions: qs };
    });
  };
  const duplicate = (i: number) => {
    setCollapsed(new Set());
    setForm((f) => ({
      ...f,
      questions: [...f.questions.slice(0, i + 1), structuredClone(f.questions[i]), ...f.questions.slice(i + 1)],
    }));
  };
  const toggle = (i: number) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (!n.delete(i)) n.add(i);
      return n;
    });

  // Unsaved draft in localStorage
  const draftKey = `examhub:draft:${examId ?? "new"}`;
  const rawDraft = useSyncExternalStore(
    noopSubscribe,
    () => {
      try {
        return localStorage.getItem(draftKey);
      } catch {
        return null;
      }
    },
    () => null,
  );
  const [draftHandled, setDraftHandled] = useState(false);
  let draft: ExamInput | null = null;
  if (!draftHandled && rawDraft && rawDraft !== JSON.stringify(initial ?? blankExam())) {
    try {
      draft = JSON.parse(rawDraft) as ExamInput;
    } catch {}
  }
  useEffect(() => {
    if (draft) return; // wait for the person to restore or discard it
    try {
      const json = JSON.stringify(form);
      if (json === JSON.stringify(initial ?? blankExam())) localStorage.removeItem(draftKey);
      else localStorage.setItem(draftKey, json);
    } catch {}
  }, [form, draft, draftKey, initial]);

  const patchQuestion = (qi: number, fn: (q: QuestionInput) => QuestionInput) =>
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q, i) => (i === qi ? fn(q) : q)),
    }));

  const removeOption = (qi: number, oi: number) =>
    patchQuestion(qi, (q) => ({
      ...q,
      options: q.options.filter((_, i) => i !== oi),
      correctIndex:
        q.correctIndex === oi
          ? 0
          : q.correctIndex > oi
            ? q.correctIndex - 1
            : q.correctIndex,
    }));

  async function handleImport(file: File) {
    setImporting(true);
    setImportErrors([]);
    const res = await parseExamFile(file);
    setImporting(false);

    if (!res.ok) {
      setImportErrors(
        res.errors
          .slice(0, 10) // не засоряем экран сотнями ошибок
          .map((e) => fmt(t.editor.importErrors[e.code], { row: e.row ?? "" })),
      );
      return;
    }

    // пустую стартовую карточку заменяем, иначе дописываем в конец
    const base =
      form.questions.length === 1 && isBlankQuestion(form.questions[0])
        ? []
        : form.questions;
    if (base.length + res.questions.length > 200) {
      setImportErrors([t.editor.importErrors.too_many]);
      return;
    }
    setForm({ ...form, questions: [...base, ...res.questions] });
  }

  async function save() {
    // 1. Простейшая валидация на клиенте перед отправкой
    if (!form.title.az.trim() && !form.title.en.trim()) {
      setError("İmtahanin adini qeyd edin(hec olmasa her hansi bir dilde:D) ");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      console.log("Data gonderilir (payload):", form);

      const endpoint = examId ? `/api/exams/${examId}` : "/api/exams";
      const method = examId ? "PUT" : "POST";

      const res = await api(endpoint, method, form);
      console.log("Serverin cavabi:", res);

      if (!res.ok) {
        setError(errorText(t, res.error));
        return;
      }

      // Успешно сохранено — перенаправляем
      try {
        localStorage.removeItem(draftKey);
      } catch {}
      router.push("/admin/exams");
      router.refresh();
    } catch (err) {
      console.error("Save error:", err);
      setError("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {draft && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm">
          <span className="mr-auto">{t.editor.draftFound}</span>
          <button type="button" className={btnGhost} onClick={() => { setForm(draft); setDraftHandled(true); }}>
            {t.editor.restore}
          </button>
          <button type="button" className={btnGhost} onClick={() => { try { localStorage.removeItem(draftKey); } catch {} setDraftHandled(true); }}>
            {t.editor.discard}
          </button>
        </div>
      )}
      <section className={`${cardCls} space-y-4`}>
        <p className="text-sm text-zinc-500">{t.editor.hint}</p>
        <LField
          label={t.editor.examTitle}
          value={form.title}
          onChange={(title) => setForm({ ...form, title })}
        />
        <LField
          label={t.editor.description}
          value={form.description}
          multiline
          onChange={(description) => setForm({ ...form, description })}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm text-zinc-600">{t.editor.duration}</span>
            <input
              type="number"
              min={1}
              max={600}
              value={form.durationMinutes}
              onChange={(e) =>
                setForm({ ...form, durationMinutes: Number(e.target.value) })
              }
              className={inputCls}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm text-zinc-600">
              {t.editor.passingScore}
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.passingScore}
              onChange={(e) =>
                setForm({ ...form, passingScore: Number(e.target.value) })
              }
              className={inputCls}
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <select aria-label={t.cats.one} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
            <option value="">{t.cats.one}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{pick(c.name, locale)}</option>
            ))}
          </select>
          <select aria-label={t.cats.difficulty} value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as Difficulty })} className={inputCls}>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{t.diff[d]}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => setForm({ ...form, published: e.target.checked })}
            className="size-5 accent-brand"
          />
          <span className="font-semibold">{t.editor.published}</span>
        </label>
      </section>

      <div className="sticky top-16 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-zinc-200 bg-surface p-3">
        <h2 className="mr-auto font-bold">
          {t.editor.questions} <span className="font-mono tabular-nums text-zinc-500">({form.questions.length})</span>
        </h2>
        <button type="button" className={btnGhost} onClick={() => setCollapsed(collapsed.size ? new Set() : new Set(form.questions.keys()))}>
          {collapsed.size ? t.editor.expand : t.editor.collapse}
        </button>
        <button type="button" className={btnGhost} onClick={() => setForm({ ...form, questions: [...form.questions, emptyQuestion()] })}>
          + {t.editor.addQuestion}
        </button>
        <div className="flex items-center gap-4">
          <ImportButton
            onFile={handleImport}
            disabled={importing}
            label={importing ? t.common.loading : t.editor.import}
          />
          <a
            href="/exam_import_template.xlsx"
            download="exam_import_template.xlsx"
            className="inline-flex items-center gap-2 text-sm font-medium text-brand hover:text-brand-dark hover:underline"
          >
            <span>{t.editor.donwloadTemplate}</span>
          </a>
        </div>
        <button type="button" onClick={save} disabled={busy} className={btnPrimary}>
          {busy ? t.common.loading : t.common.save}
        </button>
      </div>

      {importErrors.length > 0 && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <p className="font-semibold">{t.editor.importFailed}</p>
          <ul className="list-disc pl-5">
            {importErrors.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {form.questions.map((q, qi) => (
        <section key={qi} className={`${cardCls} space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold">
              {fmt(t.editor.questionN, { n: qi + 1 })}
            </h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnGhost} disabled={qi === 0} onClick={() => move(qi, -1)} aria-label={t.editor.moveUp}>↑</button>
              <button type="button" className={btnGhost} disabled={qi === form.questions.length - 1} onClick={() => move(qi, 1)} aria-label={t.editor.moveDown}>↓</button>
              <button type="button" className={btnGhost} onClick={() => duplicate(qi)}>{t.editor.duplicate}</button>
              <button type="button" className={btnGhost} onClick={() => toggle(qi)}>{collapsed.has(qi) ? t.editor.expand : t.editor.collapse}</button>
              {form.questions.length > 1 && (
                <button type="button" className={btnDanger} onClick={() => { setCollapsed(new Set()); setForm({ ...form, questions: form.questions.filter((_, i) => i !== qi) }); }}>
                  {t.editor.removeQuestion}
                </button>
              )}
            </div>
          </div>

          {!collapsed.has(qi) && (
            <>
          <LField
            label={t.editor.questionText}
            value={q.text}
            multiline
            onChange={(text) => patchQuestion(qi, (old) => ({ ...old, text }))}
          />

          <div className="space-y-3">
            <p className="text-sm font-semibold text-zinc-600">
              {t.editor.correct}
            </p>
            {q.options.map((opt, oi) => (
              <div key={oi} className="flex items-start gap-3">
                <input
                  type="radio"
                  name={`correct-${qi}`}
                  checked={q.correctIndex === oi}
                  onChange={() =>
                    patchQuestion(qi, (old) => ({ ...old, correctIndex: oi }))
                  }
                  aria-label={`${t.editor.correct}: ${fmt(t.editor.option, { n: oi + 1 })}`}
                  className="mt-4 size-5 shrink-0 accent-emerald-400"
                />
                <div className="flex-1">
                  <LField
                    label={fmt(t.editor.option, { n: oi + 1 })}
                    value={opt}
                    onChange={(v) =>
                      patchQuestion(qi, (old) => ({
                        ...old,
                        options: old.options.map((o, i) => (i === oi ? v : o)),
                      }))
                    }
                  />
                </div>
                {q.options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(qi, oi)}
                    aria-label={t.editor.removeOption}
                    title={t.editor.removeOption}
                    className="mt-2 grid size-9 shrink-0 place-items-center rounded-full text-red-600 hover:bg-red-50"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            {q.options.length < 10 && (
              <button
                type="button"
                className={btnGhost}
                onClick={() =>
                  patchQuestion(qi, (old) => ({
                    ...old,
                    options: [...old.options, emptyL()],
                  }))
                }
              >
                + {t.editor.addOption}
              </button>
            )}
          </div>
          <LField
            label={t.editor.explanation}
            value={q.explanation ?? emptyL()}
            multiline
            onChange={(explanation) => patchQuestion(qi, (old) => ({ ...old, explanation }))}
          />
            </>
          )}
        </section>
      ))}

      <button
        type="button"
        className={btnGhost}
        onClick={() =>
          setForm({ ...form, questions: [...form.questions, emptyQuestion()] })
        }
      >
        + {t.editor.addQuestion}
      </button>

      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={save}
          disabled={busy}
          className={btnPrimary}
        >
          {busy ? t.common.loading : t.common.save}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/exams")}
          className={btnGhost}
        >
          {t.common.cancel}
        </button>
      </div>
    </div>
  );
}
