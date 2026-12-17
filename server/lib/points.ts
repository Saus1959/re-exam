import type { Difficulty } from "../types/index.ts";

const MULTIPLIER: Record<Difficulty, number> = { easy: 1, medium: 1.5, hard: 2 };

/** 10 per correct answer, scaled by accuracy and difficulty. */
export const calcPoints = (score: number, total: number, difficulty: Difficulty) =>
  total ? Math.round(10 * score * (score / total) * MULTIPLIER[difficulty]) : 0;
