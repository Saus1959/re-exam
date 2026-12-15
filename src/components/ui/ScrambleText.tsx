"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const GLYPHS = "{}[]<>:;_/\\|01#@*+-=";

interface ScrambleTextProps {
  text: string;
  className?: string;
  scrambleOnMount?: boolean;
}

export default function ScrambleText({
  text,
  className = "",
  scrambleOnMount = true,
}: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);
  const timerRef = useRef<number | null>(null);

  const runScramble = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    let iteration = 0;

    timerRef.current = window.setInterval(() => {
      setDisplay(
        text
          .split("")
          .map((char, idx) => {
            if (char === " ") return " ";
            if (idx < iteration) return text[idx];
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
          .join(""),
      );

      iteration += 0.5;
      if (iteration >= text.length) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setDisplay(text);
      }
    }, 24);
  }, [text]);

  useEffect(() => {
    if (scrambleOnMount) runScramble();
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [runScramble, scrambleOnMount]);

  return (
    <span onMouseEnter={runScramble} className={className}>
      {display}
    </span>
  );
}
