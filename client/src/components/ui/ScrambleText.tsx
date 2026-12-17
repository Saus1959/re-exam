"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ScrambleTextProps {
  text: string;
  className?: string;
  scrambleOnMount?: boolean;
  admin?: boolean;
}

interface CharState {
  char: string;
  resolved: boolean;
}

const DEFAULT_GLYPHS = "{}[]<>:;_/\\|01#@*+-=";
const ADMIN_GLYPHS = "!@#$%&*?§∆Ω≠±01/\\|";

const toResolved = (value: string): CharState[] =>
  value.split("").map((char) => ({ char, resolved: true }));

export default function ScrambleText({
  text,
  className = "",
  scrambleOnMount = true,
  admin = false,
}: ScrambleTextProps) {
  const [state, setState] = useState<{ base: string; chars: CharState[] }>(
    () => ({
      base: text,
      chars: toResolved(text),
    }),
  );
  const timerRef = useRef<number | null>(null);

  if (state.base !== text) {
    setState({ base: text, chars: toResolved(text) });
  }

  const glyphs = admin ? ADMIN_GLYPHS : DEFAULT_GLYPHS;
  const step = admin ? 0.35 : 0.5;
  const intervalMs = admin ? 20 : 24;

  const runScramble = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    let iteration = 0;

    timerRef.current = window.setInterval(() => {
      setState({
        base: text,
        chars: text.split("").map((char, idx) => {
          if (char === " " || idx < iteration) {
            return { char, resolved: true };
          }
          return {
            char: glyphs[Math.floor(Math.random() * glyphs.length)],
            resolved: false,
          };
        }),
      });

      iteration += step;
      if (iteration >= text.length) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setState({ base: text, chars: toResolved(text) });
      }
    }, intervalMs);
  }, [glyphs, intervalMs, step, text]);

  useEffect(() => {
    if (scrambleOnMount) runScramble();
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [runScramble, scrambleOnMount]);

  const rootCls = admin
    ? "font-mono font-bold hover:text-red-600 dark:hover:text-red-500"
    : "";

  return (
    <span
      onMouseEnter={runScramble}
      className={`${rootCls} ${className}`.trim()}
    >
      {state.chars.map((item, i) => (
        <span
          key={i}
          className={
            admin && !item.resolved
              ? "text-red-500 dark:text-red-400"
              : undefined
          }
        >
          {item.char}
        </span>
      ))}
    </span>
  );
}
