import type { Difficulty } from "@/types";

export const inputCls =
  "w-full rounded-lg border border-zinc-300 bg-surface px-3.5 py-2.5 text-sm text-navy placeholder:text-zinc-400 outline-none transition focus:border-brand focus:ring-3 focus:ring-brand/15";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white dark:text-zinc-950 shadow-xs transition hover:bg-brand-dark active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-surface px-4 py-2 text-sm font-medium text-navy transition hover:border-zinc-400 hover:bg-zinc-50 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";

export const btnDanger =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-surface px-3.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 active:scale-[0.99] disabled:opacity-50";

export const cardCls =
  "rounded-xl border border-zinc-200 bg-surface p-6 shadow-2xs";

export const pillCls =
  "inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-600";
export const passPillCls =
  "inline-flex items-center gap-1.5 rounded-md border border-emerald-300/70 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700";
export const failPillCls =
  "inline-flex items-center gap-1.5 rounded-md border border-red-300/70 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600";

export const diffBadgeCls: Record<Difficulty, string> = {
  easy: "inline-flex items-center rounded-md border border-emerald-300/70 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700",
  medium:
    "inline-flex items-center rounded-md border border-amber-300/70 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-600",
  hard: "inline-flex items-center rounded-md border border-red-300/70 bg-red-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-600",
};

export const thCls =
  "px-4 py-3 text-left font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500";
export const tdCls = "px-4 py-3.5 text-sm";
