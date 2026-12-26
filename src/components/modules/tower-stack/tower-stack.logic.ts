import type { Difficulty } from '@/types/game';

import { gaussian } from '@/libraries/utilities/game/random';

export const FLOORS_TO_WIN = 10;
export const FIELD_WIDTH = 100;
export const START_WIDTH = 40;

/** A drop within this many units of the floor below counts as perfect and keeps the full width. */
const PERFECT_TOLERANCE = 1.2;

/** Anything overlapping less than this falls off entirely. */
const MIN_OVERLAP = 0.8;

export interface Floor {
  left: number;
  width: number;
}

/** Time the moving floor takes to cross the field and return. */
export const SWEEP_PERIOD_MS: Record<Difficulty, number> = { easy: 2600, hard: 1500, medium: 2000 };

/** Each floor the sweep speeds up a little. */
export const SPEED_UP_PER_FLOOR = 0.96;

/** How long the CPU takes per drop. */
export const CPU_DROP_INTERVAL_MS: Record<Difficulty, number> = {
  easy: 1900,
  hard: 1250,
  medium: 1550,
};

/** Standard deviation of the CPU's drop position error, in field units. */
const CPU_ERROR: Record<Difficulty, number> = { easy: 8, hard: 2.2, medium: 4.5 };

/** Where the CPU releases its floor: roughly above the tower, with some error. */
export function cpuDropLeft(below: Floor, difficulty: Difficulty): number {
  const target = below.left + gaussian(0, CPU_ERROR[difficulty]);

  return Math.min(FIELD_WIDTH - below.width, Math.max(0, target));
}

export function initialFloor(): Floor {
  return { left: (FIELD_WIDTH - START_WIDTH) / 2, width: START_WIDTH };
}

/** The floor that stays after dropping `dropped` onto `below`, or null when it misses completely. */
export function landFloor(below: Floor, dropped: Floor): Floor | null {
  if (Math.abs(dropped.left - below.left) <= PERFECT_TOLERANCE) {
    return { left: below.left, width: below.width };
  }

  const left = Math.max(below.left, dropped.left);
  const right = Math.min(below.left + below.width, dropped.left + dropped.width);
  const overlap = right - left;

  return overlap < MIN_OVERLAP ? null : { left, width: overlap };
}

/** Left edge of a moving floor of `width`, sweeping linearly from wall to wall. */
export function sweepLeft(elapsedMs: number, periodMs: number, width: number): number {
  const phase = (elapsedMs % periodMs) / periodMs;
  const travel = phase < 0.5 ? phase * 2 : 2 - phase * 2;

  return travel * (FIELD_WIDTH - width);
}
