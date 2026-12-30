import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  HelpCircle,
  Search,
  Target,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import ExamSourceBadge from "@/components/ExamSourceBadge";
import {
  btnGhost,
  btnPrimary,
  diffBadgeCls,
  inputCls,
  passPillCls,
  pillCls,
} from "@/components/ui";
import { StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";
import ScrambleText from "@/components/ui/ScrambleText";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { fmt, pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { listAttemptsForUser } from "@/lib/attempts";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { listExams } from "@/lib/exams";
import { DIFFICULTIES } from "@/types";

type Query = {
  q?: string;
  category?: string;
  difficulty?: string;
  source?: string;
  status?: string;
};

async function HomeContent({ searchParams }: { searchParams: Promise<Query> }) {
  const [query, user] = await Promise.all([searchParams, requireUser()]);
  if (user.role === "admin") redirect("/admin");

  const { t, locale } = await getDict();
  const [exams, attempts, categories] = await Promise.all([
    listExams(true),
    listAttemptsForUser(user.id),
    listCategories(),
  ]);

  const sourceCopy =
    locale === "az"
      ? { label: "Mənbə", official: "Rəsmi", community: "İcma" }
      : { label: "Source", official: "Official", community: "Community" };

  const catMap = new Map(categories.map((c) => [c.id, pick(c.name, locale)]));
  const countByCategory = new Map<string, number>();
  for (const e of exams) {
    countByCategory.set(e.category, (countByCategory.get(e.category) ?? 0) + 1);
  }

  const best = new Map<string, number>();
  for (const a of attempts) {
    if (a.status === "finished") {
      best.set(a.examId, Math.max(best.get(a.examId) ?? 0, a.percent));
    }
  }

  const q = String(query.q ?? "").toLowerCase();
  const shown = exams.filter((x) => {
    const examSource = x.source ?? "official";
    return (
      `${x.title.az} ${x.title.en}`.toLowerCase().includes(q) &&
      (!query.category || x.category === query.category) &&
      (!query.difficulty || x.difficulty === query.difficulty) &&
      (!query.source || examSource === query.source) &&
      (!query.status || best.has(x.id) === (query.status === "taken"))
    );
  });

  const hasFilters = Boolean(
    query.q ||
    query.category ||
    query.difficulty ||
    query.source ||
    query.status,
  );

  const chip = (id: string, label: string, count: number) => {
    const active = (query.category ?? "") === id;
    return (
      <Link
        key={id}
        href={{ pathname: "/", query: { ...query, category: id || undefined } }}
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
          active
            ? "border-brand bg-brand text-white dark:text-zinc-950"
            : "border-zinc-200 bg-surface text-zinc-600 hover:border-zinc-300 hover:text-navy"
        }`}
      >
        <span>{label}</span>
        <span
          className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
            active ? "bg-black/15 text-current" : "bg-zinc-100 text-zinc-500"
          }`}
        >
          {count}
        </span>
      </Link>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <p className="font-mono text-xs font-semibold text-brand">
            <ScrambleText text="// catalog.list()" />
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {t.home.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{t.home.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span className={pillCls}>
            {exams.length} {t.nav.exams.toLowerCase()}
          </span>
          <span className={passPillCls}>
            <CheckCircle2 size={13} />
            {best.size}/{exams.length}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {chip("", t.cats.all, exams.length)}
          {categories.map((c) =>
            chip(c.id, pick(c.name, locale), countByCategory.get(c.id) ?? 0),
          )}
        </div>

        <form
          key={JSON.stringify(query)}
          className="flex flex-wrap items-center gap-2"
        >
          <input type="hidden" name="category" value={query.category ?? ""} />
          <div className="relative min-w-56 flex-1 sm:max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              name="q"
              defaultValue={query.q}
              placeholder={t.cats.search}
              aria-label={t.cats.search}
              className={`${inputCls} pl-9`}
            />
          </div>
          <select
            name="difficulty"
            defaultValue={query.difficulty}
            aria-label={t.cats.difficulty}
            className={`${inputCls} sm:max-w-44`}
          >
            <option value="">{t.cats.difficulty}</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {t.diff[d]}
              </option>
            ))}
          </select>
          <select
            name="source"
            defaultValue={query.source}
            aria-label={sourceCopy.label}
            className={`${inputCls} sm:max-w-44`}
          >
            <option value="">{sourceCopy.label}</option>
            <option value="official">{sourceCopy.official}</option>
            <option value="community">{sourceCopy.community}</option>
          </select>
          <select
            name="status"
            defaultValue={query.status}
            aria-label={t.common.status}
            className={`${inputCls} sm:max-w-44`}
          >
            <option value="">{t.common.status}</option>
            <option value="taken">{t.cats.taken}</option>
            <option value="new">{t.home.notTaken}</option>
          </select>
          <button type="submit" className={btnPrimary}>
            {t.cats.apply}
          </button>
          {hasFilters && (
            <Link href="/" className={btnGhost}>
              {t.common.reset}
            </Link>
          )}
        </form>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-surface p-12 text-center">
          <p className="text-sm text-zinc-500">{t.home.empty}</p>
          {hasFilters && (
            <Link href="/" className={`${btnGhost} mt-4`}>
              {t.common.reset}
            </Link>
          )}
        </div>
      ) : (
        <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((exam) => {
            const result = best.get(exam.id);
            const passed = result !== undefined && result >= exam.passingScore;
            const catName = catMap.get(exam.category);

            return (
              <StaggerItem key={exam.id}>
                <SpotlightCard className="h-full transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md">
                  <Link
                    href={`/exams/${exam.id}`}
                    className="group flex h-full flex-col justify-between p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="truncate font-mono text-[11px] font-medium text-zinc-500">
                          {catName ? `#${catName}` : "#general"}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <ExamSourceBadge
                            source={exam.source}
                            locale={locale}
                          />
                          <span className={diffBadgeCls[exam.difficulty]}>
                            {t.diff[exam.difficulty]}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h2 className="text-base font-bold leading-snug tracking-tight transition-colors group-hover:text-brand">
                          {pick(exam.title, locale)}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-500">
                          {pick(exam.description, locale)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs text-zinc-500 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <HelpCircle size={13} className="text-zinc-400" />
                          {fmt(t.home.questions, { n: exam.questions.length })}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={13} className="text-zinc-400" />
                          {fmt(t.home.minutes, { n: exam.durationMinutes })}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Target size={13} className="text-zinc-400" />
                          {fmt(t.home.passMark, { n: exam.passingScore })}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-zinc-100 pt-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          {result === undefined ? (
                            <span className="font-mono text-xs text-zinc-400">
                              {t.home.notTaken}
                            </span>
                          ) : (
                            <div className="space-y-1 pr-3">
                              <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                                <span
                                  className={
                                    passed
                                      ? "font-semibold text-brand"
                                      : "font-semibold text-amber-600"
                                  }
                                >
                                  {fmt(t.home.best, { n: result })}
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                                <div
                                  className={`h-full rounded-full ${passed ? "bg-brand" : "bg-amber-500"}`}
                                  style={{ width: `${Math.min(100, result)}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-navy transition group-hover:border-brand group-hover:bg-brand group-hover:text-white dark:group-hover:text-zinc-950">
                          {t.home.open}
                          <ArrowUpRight size={14} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </SpotlightCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}
    </div>
  );
}

function HomePageFallback() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
        <div className="space-y-2">
          <div className="h-4 w-32 animate-pulse rounded bg-zinc-200/70" />
          <div className="h-8 w-56 animate-pulse rounded-lg bg-zinc-200/70" />
          <div className="h-4 w-72 animate-pulse rounded bg-zinc-200/50" />
        </div>
        <div className="flex gap-2">
          <div className="h-6 w-20 animate-pulse rounded-full bg-zinc-200/60" />
          <div className="h-6 w-16 animate-pulse rounded-full bg-zinc-200/60" />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <div className="h-8 w-20 animate-pulse rounded-lg bg-zinc-200/60" />
          <div className="h-8 w-28 animate-pulse rounded-lg bg-zinc-200/60" />
          <div className="h-8 w-24 animate-pulse rounded-lg bg-zinc-200/60" />
        </div>
        <div className="h-10 w-full animate-pulse rounded-lg bg-zinc-200/50" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-52 animate-pulse rounded-xl bg-zinc-200/60" />
        <div className="h-52 animate-pulse rounded-xl bg-zinc-200/60" />
        <div className="h-52 animate-pulse rounded-xl bg-zinc-200/60" />
      </div>
    </div>
  );
}

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return (
    <Suspense fallback={<HomePageFallback />}>
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
