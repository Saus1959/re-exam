import { Award, Trophy } from "lucide-react";
import Link from "next/link";
import { tdCls, thCls } from "@/components/ui";
import { StaggerGrid, StaggerItem } from "@/components/ui/MotionPrimitives";
import ScrambleText from "@/components/ui/ScrambleText";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { pick } from "@/i18n";
import { getDict } from "@/i18n/server";
import { requireUser } from "@/lib/auth";
import { listCategories } from "@/lib/categories";
import { getLeaderboard } from "@/lib/leaderboard";
import { isObjectId } from "@/lib/utils";

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const user = await requireUser();
  const raw = (await searchParams).category;
  const category = raw && isObjectId(raw) ? raw : undefined;
  const { t, locale } = await getDict();
  const [categories, rows] = await Promise.all([
    listCategories(),
    getLeaderboard(category),
  ]);
  const table = rows.filter(
    (x) => (x.place > 3 && x.place <= 20) || (x.place > 20 && x.id === user.id),
  );
  const me = rows.find((x) => x.id === user.id);

  const podiumStyle = [
    "!border-amber-400/70 ring-1 ring-amber-400/20",
    "!border-zinc-300",
    "!border-amber-700/40",
  ];
  const medalColor = ["text-amber-500", "text-zinc-400", "text-amber-700"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
        <div>
          <p className="font-mono text-xs font-semibold text-brand">
            <ScrambleText text="// leaderboard.rank()" />
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {t.board.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">{t.board.subtitle}</p>
        </div>

        {me && (
          <div className="inline-flex items-center gap-2.5 rounded-lg border border-brand/30 bg-brand-soft px-3.5 py-2 font-mono text-xs font-bold text-brand tabular-nums">
            <Award size={15} />
            <span>
              {t.board.yours}: #{me.place} · {me.points} pts
            </span>
          </div>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/leaderboard"
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            !category
              ? "border-brand bg-brand text-white dark:text-zinc-950"
              : "border-zinc-200 bg-surface text-zinc-600 hover:border-zinc-300"
          }`}
        >
          {t.board.overall}
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/leaderboard?category=${c.id}`}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              category === c.id
                ? "border-brand bg-brand text-white dark:text-zinc-950"
                : "border-zinc-200 bg-surface text-zinc-600 hover:border-zinc-300"
            }`}
          >
            {pick(c.name, locale)}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 bg-surface p-10 text-center text-sm text-zinc-500">
          {t.common.empty}
        </p>
      ) : (
        <>
          {/* Top 3 Podium */}
          <StaggerGrid className="grid gap-4 sm:grid-cols-3">
            {rows.slice(0, 3).map((x, idx) => {
              const isMe = x.id === user.id;
              return (
                <StaggerItem key={x.id}>
                  <SpotlightCard
                    className={`h-full p-5 ${podiumStyle[idx]} ${isMe ? "!bg-brand-soft" : ""}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold ${medalColor[idx]}`}
                      >
                        <Trophy size={16} />#{x.place}
                      </span>
                      {isMe && (
                        <span className="rounded bg-brand px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-white dark:text-zinc-950">
                          {t.adminUsers.you}
                        </span>
                      )}
                    </div>

                    <div className="my-4">
                      <p className="truncate text-base font-bold">{x.name}</p>
                      <p className="mt-1 font-mono text-3xl font-bold tracking-tight text-brand tabular-nums">
                        {x.points}{" "}
                        <span className="text-xs font-normal text-zinc-500">
                          pts
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-zinc-100 pt-3 font-mono text-xs text-zinc-500 tabular-nums">
                      <span>
                        {t.board.tests}:{" "}
                        <strong className="text-navy">{x.tests}</strong>
                      </span>
                      <span>
                        {t.board.accuracy}:{" "}
                        <strong className="text-navy">{x.accuracy}%</strong>
                      </span>
                    </div>
                  </SpotlightCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>

          {/* Ranks 4+ */}
          {table.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-surface shadow-2xs">
              <table className="w-full min-w-160">
                <thead className="border-b border-zinc-200 bg-zinc-50">
                  <tr>
                    <th className={thCls}>#</th>
                    <th className={thCls}>{t.common.name}</th>
                    <th className={thCls}>{t.board.tests}</th>
                    <th className={thCls}>{t.board.average}</th>
                    <th className={thCls}>{t.board.accuracy}</th>
                    <th className={thCls}>{t.board.points}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 font-mono tabular-nums">
                  {table.map((x) => (
                    <tr
                      key={x.id}
                      className={
                        x.id === user.id
                          ? "bg-brand-soft font-semibold"
                          : "hover:bg-zinc-50/70"
                      }
                    >
                      <td className={`${tdCls} text-zinc-500`}>#{x.place}</td>
                      <td className={`${tdCls} font-sans font-semibold`}>
                        {x.name}
                      </td>
                      <td className={tdCls}>{x.tests}</td>
                      <td className={tdCls}>{x.average}%</td>
                      <td className={tdCls}>{x.accuracy}%</td>
                      <td className={`${tdCls} font-bold text-brand`}>
                        {x.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
