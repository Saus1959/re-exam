import Link from "next/link";
import { redirect } from "next/navigation";
import { DIFFICULTIES } from "@/types";
import { listCategories } from "@/lib/categories";
import { btnPrimary, inputCls, passPillCls, pillCls } from "@/components/ui";
import { fmt, pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { listAttemptsForUser } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";
import { listExams } from "@/lib/exams";

type Query = { q?: string; category?: string; difficulty?: string; status?: string };

export default async function HomePage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const user = await requireUser();
  if (user.role === "admin") redirect("/admin");

  const { t, locale } = await getDict();
  const [exams, attempts] = await Promise.all([listExams(true), listAttemptsForUser(user.id)]);

  const best = new Map<string, number>();
  for (const a of attempts) {
    if (a.status === "finished") best.set(a.examId, Math.max(best.get(a.examId) ?? 0, a.percent));
  }

  const categories = await listCategories();
  const q = String(query.q ?? "").toLowerCase();
  const shown = exams.filter(
    (x) =>
      `${x.title.az} ${x.title.en}`.toLowerCase().includes(q) &&
      (!query.category || x.category === query.category) &&
      (!query.difficulty || x.difficulty === query.difficulty) &&
      (!query.status || best.has(x.id) === (query.status === "taken")),
  );
  const chip = (id: string, label: string) => (
    <Link key={id} href={{ pathname: "/", query: { ...query, category: id } }} className={(query.category ?? "") === id ? passPillCls : pillCls}>
      {label}
    </Link>
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">{t.home.title}</h1>
        <p className="mt-1 text-zinc-500">{t.home.subtitle}</p>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {chip("", t.cats.all)}
          {categories.map((c) => chip(c.id, pick(c.name, locale)))}
        </div>
        <form key={JSON.stringify(query)} className="flex flex-wrap gap-2">
          <input type="hidden" name="category" value={query.category ?? ""} />
          <input name="q" defaultValue={query.q} placeholder={t.cats.search} aria-label={t.cats.search} className={`${inputCls} max-w-xs`} />
          <select name="difficulty" defaultValue={query.difficulty} aria-label={t.cats.difficulty} className={`${inputCls} max-w-48`}>
            <option value="">{t.cats.difficulty}</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>{t.diff[d]}</option>
            ))}
          </select>
          <select name="status" defaultValue={query.status} aria-label={t.common.status} className={`${inputCls} max-w-48`}>
            <option value="">{t.common.status}</option>
            <option value="taken">{t.cats.taken}</option>
            <option value="new">{t.home.notTaken}</option>
          </select>
          <button type="submit" className={btnPrimary}>{t.cats.apply}</button>
        </form>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-xl bg-zinc-50 p-8 text-center text-zinc-500">{t.home.empty}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((exam) => {
            const result = best.get(exam.id);
            return (
              <Link
                key={exam.id}
                href={`/exams/${exam.id}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-surface transition hover:border-brand"
              >
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <h2 className="text-lg font-semibold leading-snug">{pick(exam.title, locale)}</h2>
                  <p className="line-clamp-3 flex-1 text-sm text-zinc-600">
                    {pick(exam.description, locale)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className={pillCls}>{t.diff[exam.difficulty]}</span>
                    <span className={pillCls}>{fmt(t.home.questions, { n: exam.questions.length })}</span>
                    <span className={pillCls}>{fmt(t.home.minutes, { n: exam.durationMinutes })}</span>
                    <span className={pillCls}>{fmt(t.home.passMark, { n: exam.passingScore })}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm font-bold text-brand">
                      {result === undefined ? t.home.notTaken : fmt(t.home.best, { n: result })}
                    </span>
                    <span className="rounded-lg bg-brand-soft px-4 py-2 text-sm font-bold text-brand transition group-hover:bg-brand group-hover:text-white">
                      {t.home.open}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
