import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import {
  btnGhost,
  btnPrimary,
  passPillCls,
  pillCls,
  tdCls,
  thCls,
} from "@/components/ui";
import { pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { listExams } from "@/lib/exams";
import { Suspense } from "react";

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
  const exams = await listExams(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold md:text-4xl">
          {t.adminExams.title}
        </h1>
        <Link href="/admin/exams/new" className={btnPrimary}>
          + {t.adminExams.new}
        </Link>
      </div>

      {exams.length === 0 ? (
        <p className="rounded-xl bg-zinc-50 p-6 text-center text-zinc-500">
          {t.common.empty}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl ring-1 ring-zinc-200">
          <table className="w-full min-w-160">
            <thead className="bg-zinc-50">
              <tr>
                <th className={thCls}>{t.common.exam}</th>
                <th className={thCls}>{t.adminExams.questions}</th>
                <th className={thCls}>{t.common.status}</th>
                <th className={thCls}>{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {exams.map((exam) => (
                <tr key={exam.id}>
                  <td className={`${tdCls} font-semibold`}>
                    {pick(exam.title, locale)}
                  </td>
                  <td className={tdCls}>{exam.questions.length}</td>
                  <td className={tdCls}>
                    <span className={exam.published ? passPillCls : pillCls}>
                      {exam.published
                        ? t.adminExams.published
                        : t.adminExams.draft}
                    </span>
                  </td>
                  <td className={tdCls}>
                    <div className="flex gap-2">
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
