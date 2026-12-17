"use client";

import confetti from "canvas-confetti";
import { useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";

interface ResultCelebrationProps {
  percent: number;
  passed: boolean;
}

export default function ResultCelebration({
  percent,
  passed,
}: ResultCelebrationProps) {
  const raw = useMotionValue(0);
  const spring = useSpring(raw, { stiffness: 85, damping: 18 });
  const [value, setValue] = useState(0);

  useEffect(() => {
    const unsubscribe = spring.on("change", (latest) => {
      setValue(Math.round(latest));
    });
    raw.set(percent);

    if (passed) {
      const colors = ["#10b981", "#34d399", "#059669", "#e4e4e7"];
      void confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.55 },
        colors,
        disableForReducedMotion: true,
      });
    }

    return unsubscribe;
  }, [passed, percent, raw, spring]);

  return (
    <p className="font-mono text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
      {value}%
    </p>
  );
}
