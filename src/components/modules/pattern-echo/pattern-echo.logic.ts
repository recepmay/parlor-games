import type { Difficulty } from '@/types/game';

import { randomInt } from '@/libraries/utilities/game/random';

export const PAD_COLORS = ['violet', 'orange', 'mint', 'pink'] as const;

/** A pad is its index in `PAD_COLORS`. */
export type Pad = number;

export type PadColor = (typeof PAD_COLORS)[number];

/** Rounds to clear to win, and how long each step of the sequence is shown. */
export const SETUPS: Record<Difficulty, { goal: number; stepMs: number }> = {
  easy: { goal: 8, stepMs: 750 },
  hard: { goal: 16, stepMs: 420 },
  medium: { goal: 12, stepMs: 560 },
};

/** One tone per pad, from a C major chord, for the optional sound. */
export const TONES: readonly number[] = [261.63, 329.63, 392, 523.25];

const FASTEST_STEP_MS = 240;
const SPEED_UP_PER_LEVEL_MS = 14;

export type InputCheck = 'complete' | 'partial' | 'wrong';

/** Compares the pads pressed so far with the start of the sequence. */
export function checkInput(sequence: readonly Pad[], input: readonly Pad[]): InputCheck {
  if (input.length > sequence.length) return 'wrong';
  for (let index = 0; index < input.length; index++)
    if (input[index] !== sequence[index]) return 'wrong';

  return input.length === sequence.length ? 'complete' : 'partial';
}

/** The sequence with one more random pad on the end. */
export function extendSequence(sequence: readonly Pad[]): Pad[] {
  return [...sequence, randomInt(0, PAD_COLORS.length)];
}

/** The best level kept in storage, or 0 when nothing valid is stored. */
export function parseBest(raw: null | string): number {
  const value = Number(raw);

  return Number.isInteger(value) && value > 0 ? value : 0;
}

/** The sequence plays a little faster as the level climbs. */
export function stepDuration(difficulty: Difficulty, level: number): number {
  return Math.max(FASTEST_STEP_MS, SETUPS[difficulty].stepMs - (level - 1) * SPEED_UP_PER_LEVEL_MS);
}
