import Link from "next/link";
import { Suspense } from "react";
import DeleteButton from "@/components/DeleteButton";
import {
  btnGhost,
  btnPrimary,
  diffBadgeCls,
  passPillCls,
  pillCls,
  tdCls,
  thCls,
} from "@/components/ui";
import { pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { listCategories } from "@/lib/categories";
import { listExams } from "@/lib/exams";

export default function AdminExamsPage() {
  return (
    <Suspense fallback={<ExamsSkeleton />}>
      <ExamsContent />
    </Suspense>
  );
}

function ExamsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-10 w-1/3 rounded-xl bg-zinc-100" />
      <div className="h-48 rounded-xl bg-zinc-100" />
    </div>
  );
}

async function ExamsContent() {
  const { t, locale } = await getDict();
  const [exams, categories] = await Promise.all([
    listExams(false),
    listCategories(),
  ]);
  const catMap = new Map(categories.map((c) => [c.id, pick(c.name, locale)]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-5">
        <div>
          <p className="font-mono text-xs font-semibold text-brand">
            // admin.exams()
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {t.adminExams.title}
          </h1>
        </div>
        <Link href="/admin/exams/new" className={btnPrimary}>
          + {t.adminExams.new}
        </Link>
      </div>

      {exams.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-surface p-8 text-center text-sm text-zinc-500">
          {t.common.empty}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-surface shadow-2xs">
          <table className="w-full min-w-180">
            <thead className="border-b border-zinc-200 bg-zinc-50">
              <tr>
                <th className={thCls}>{t.common.exam}</th>
                <th className={thCls}>{t.cats.one}</th>
                <th className={thCls}>{t.cats.difficulty}</th>
                <th className={thCls}>{t.adminExams.questions}</th>
                <th className={thCls}>{t.common.status}</th>
                <th className={thCls}>{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {exams.map((exam) => (
                <tr key={exam.id} className="hover:bg-zinc-50/70">
                  <td className={`${tdCls} font-semibold`}>
                    {pick(exam.title, locale)}
                  </td>
                  <td className={`${tdCls} font-mono text-xs text-zinc-500`}>
                    {catMap.get(exam.category)
                      ? `#${catMap.get(exam.category)}`
                      : "—"}
                  </td>
                  <td className={tdCls}>
                    <span className={diffBadgeCls[exam.difficulty]}>
                      {t.diff[exam.difficulty]}
                    </span>
                  </td>
                  <td className={`${tdCls} font-mono tabular-nums`}>
                    {exam.questions.length}
                  </td>
                  <td className={tdCls}>
                    <span className={exam.published ? passPillCls : pillCls}>
                      {exam.published
                        ? t.adminExams.published
                        : t.adminExams.draft}
                    </span>
                  </td>
                  <td className={tdCls}>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/exams/${exam.id}`}
                        className={btnGhost}
                      >
                        {t.common.edit}
                      </Link>
                      <DeleteButton url={`/api/exams/${exam.id}`} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
