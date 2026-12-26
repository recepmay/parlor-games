import type { Difficulty } from '@/types/game';

import { gaussian, randomInt } from '@/libraries/utilities/game/random';

export const ROUND_COUNT = 3;

/** The clock is visible for this long, then hidden so you have to count in your head. */
export const VISIBLE_MS = 2000;

export const pickTarget = (): number => randomInt(6, 15);

/** Absolute error in seconds between where the player stopped and the target. */
export const timingError = (stoppedAtMs: number, targetSeconds: number): number =>
  Math.abs(stoppedAtMs / 1000 - targetSeconds);

/** Spread (seconds) of the CPU's internal clock, which also drifts a little long or short. */
const SPREAD: Record<Difficulty, number> = { easy: 0.9, hard: 0.18, medium: 0.45 };

export function cpuStopTime(targetSeconds: number, difficulty: Difficulty): number {
  return Math.max(0.3, targetSeconds + gaussian(0, SPREAD[difficulty])) * 1000;
}

export function judge(
  youErrors: readonly number[],
  cpuErrors: readonly number[]
): 'draw' | 'lose' | 'win' {
  let you = 0;
  let cpu = 0;
  youErrors.forEach((otherTimingError, index) => {
    const other = cpuErrors[index] as number;
    if (otherTimingError < other) you++;
    else if (otherTimingError > other) cpu++;
  });
  if (you !== cpu) return you > cpu ? 'win' : 'lose';
  const sum = (numbers: readonly number[]) => numbers.reduce((total, value) => total + value, 0);
  if (sum(youErrors) === sum(cpuErrors)) return 'draw';

  return sum(youErrors) < sum(cpuErrors) ? 'win' : 'lose';
}
