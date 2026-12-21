"use client";

import { motion } from "motion/react";
import Link from "next/link";
import ScrambleText from "@/components/ui/ScrambleText";

interface LogoProps {
  href?: string;
  showImport?: boolean;
  size?: "sm" | "md";
  /** "white" is for always-dark surfaces: fixed colors, so the dark theme cannot dim them. */
  color?: "black" | "white";
}

export default function Logo({
  href = "/",
  showImport = false,
  size = "md",
  color = "black",
}: LogoProps) {
  const boxSize = size === "sm" ? "size-7 text-[11px]" : "size-8 text-xs";
  const textSize = size === "sm" ? "text-base" : "text-lg";
  const palette =
    color === "white"
      ? {
          word: "text-white",
          badge: "border-white/15 bg-white/10 text-[#d4d4d8]",
        }
      : {
          word: "text-navy",
          badge: "border-zinc-200 bg-zinc-100 text-zinc-500",
        };

  return (
    <Link
      href={href}
      className="group inline-flex flex-col gap-1.5 select-none"
    >
      <span className="inline-flex items-center gap-2.5">
        <motion.span
          whileHover={{ rotate: [0, -6, 6, 0], scale: 1.06 }}
          transition={{ duration: 0.35 }}
          className={`grid ${boxSize} place-items-center rounded-lg border border-zinc-300 bg-zinc-900 font-mono font-bold tracking-tighter text-emerald-400 shadow-xs transition-colors group-hover:border-brand dark:border-zinc-700 dark:bg-zinc-950`}
        >
          {"{:_}"}
        </motion.span>
        <span
          className={`font-mono ${textSize} font-bold tracking-tight ${palette.word}`}
        >
          <ScrambleText text="re:exam" scrambleOnMount={false} />
        </span>
        <span
          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${palette.badge}`}
        >
          esm
        </span>
      </span>

      {showImport && (
        <code className="font-mono text-xs text-[#d4d4d8]">
          <span className="text-sky-400">import</span> {"{ "}
          <span className="text-white">exam</span>
          {" } "}
          <span className="text-sky-400">from</span>{" "}
          <span className="text-emerald-400">
            &apos;
            <ScrambleText text="re:exam" />
            &apos;
          </span>
          ;
        </code>
      )}
    </Link>
  );
}
