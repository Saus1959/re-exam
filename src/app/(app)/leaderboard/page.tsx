import Link from "next/link";
import { cardCls, passPillCls, pillCls, tdCls, thCls } from "@/components/ui";
import { pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getLeaderboard } from "@/lib/leaderboard";
import { isObjectId } from "@/lib/utils";

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const user = await requireUser();
  const raw = (await searchParams).category;
  const category = raw && isObjectId(raw) ? raw : undefined;
  const { t, locale } = await getDict();
  const [categories, rows] = await Promise.all([listCategories(), getLeaderboard(category)]);
  const table = rows.filter((x) => (x.place > 3 && x.place <= 20) || (x.place > 20 && x.id === user.id));
  const me = rows.find((x) => x.id === user.id);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t.board.title}</h1>
      <div className="flex flex-wrap gap-2">
        <Link href="/leaderboard" className={category ? pillCls : passPillCls}>{t.board.overall}</Link>
        {categories.map((c) => (
          <Link key={c.id} href={`/leaderboard?category=${c.id}`} className={category === c.id ? passPillCls : pillCls}>
            {pick(c.name, locale)}
          </Link>
        ))}
      </div>
      {me && <p className="font-mono tabular-nums">{t.board.yours}: #{me.place}</p>}
      {rows.length === 0 && <p>{t.common.empty}</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        {rows.slice(0, 3).map((x) => (
          <div key={x.id} className={`${cardCls} ${x.id === user.id ? "!bg-brand-soft" : ""}`}>
            <p className="font-mono text-zinc-500">#{x.place}</p>
            <p className="font-bold">{x.name}</p>
            <p className="font-mono text-2xl tabular-nums">{x.points}</p>
            <p className="text-sm text-zinc-500">{t.board.tests}: {x.tests}. {t.board.accuracy}: {x.accuracy}%</p>
          </div>
        ))}
      </div>
      {table.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-surface">
          <table className="w-full min-w-160">
            <thead>
              <tr>
                {["#", t.common.name, t.board.tests, t.board.average, t.board.accuracy, t.board.points].map((label) => (
                  <th key={label} className={thCls}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
              {table.map((x) => (
                <tr key={x.id} className={x.id === user.id ? "bg-brand-soft" : ""}>
                  {[x.place, x.name, x.tests, `${x.average}%`, `${x.accuracy}%`, x.points].map((value, i) => (
                    <td key={i} className={tdCls}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
