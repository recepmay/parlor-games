import type { Difficulty } from '@/types/game';

import { gaussian, randomBetween, randomInt } from '@/libraries/utilities/game/random';

export const ROUND_COUNT = 6;

export interface CutRound {
  kind: 'cut';
  /** Blade speed in percent of the bar per second. */
  speed: number;
  /** Where to cut, as a percentage of the bar (0–100). */
  target: number;
}

export interface FillRound {
  /** Left edge of the gap and its width, both in percent of the track. */
  gapLeft: number;
  gapWidth: number;
  kind: 'fill';
  speed: number;
}

export type Round = CutRound | FillRound;

export type RoundKind = 'cut' | 'fill';

/** Rounds alternate between cutting and filling and get faster each time. */
export function buildRounds(): Round[] {
  return Array.from({ length: ROUND_COUNT }, (_, index): Round => {
    const speed = 62 + index * 13;
    if (index % 2 === 0) return { kind: 'cut', speed, target: randomInt(10, 91) };
    const gapWidth = randomInt(13, 21);

    return { gapLeft: randomInt(4, 97 - gapWidth), gapWidth, kind: 'fill', speed };
  });
}

/** 100 for a perfect cut, losing 5 points per percentage point of error. */
export function cutScore(cutAt: number, target: number): number {
  return Math.max(0, Math.round(100 - Math.abs(cutAt - target) * 5));
}

/** Share of the gap covered by a block exactly as wide as the gap, as 0–100. */
export function fillScore(blockLeft: number, gapLeft: number, gapWidth: number): number {
  const overlap = Math.max(0, gapWidth - Math.abs(blockLeft - gapLeft));

  return Math.round((overlap / gapWidth) * 100);
}

/** Standard deviation of the CPU's aim, in percentage points. */
const AIM_ERROR: Record<Difficulty, number> = { easy: 11, hard: 2.4, medium: 6 };

export function cpuCutPosition(target: number, difficulty: Difficulty): number {
  return Math.min(100, Math.max(0, target + gaussian(0, AIM_ERROR[difficulty])));
}

export function cpuFillLeft(gapLeft: number, difficulty: Difficulty): number {
  return gapLeft + gaussian(0, AIM_ERROR[difficulty] * 0.8) + randomBetween(-0.5, 0.5);
}
