import type { Difficulty } from '@/types/game';

import { randomBetween } from '@/libraries/utilities/random';

/** Lead (in words) at which the loser is flung off the catapult. */
export const LAUNCH_LEAD = 3;
/** Time allowed per word. */
export const WORD_TIME_MS = 8000;

/**
 * Tug-of-war position: positive = you are ahead, negative = the CPU is.
 * Each word is a race; the winner of the word pulls the beam one step their way.
 * Reaching ±LAUNCH_LEAD ends the match.
 */
export function pull(position: number, winner: 'cpu' | 'none' | 'you'): number {
  if (winner === 'none') return position;
  const next = position + (winner === 'you' ? 1 : -1);
  return Math.max(-LAUNCH_LEAD, Math.min(LAUNCH_LEAD, next));
}

export const launched = (position: number): 'cpu' | 'you' | null =>
  position >= LAUNCH_LEAD ? 'cpu' : position <= -LAUNCH_LEAD ? 'you' : null;

/** `launched()` returns who got flung off, i.e. the loser. */

const MS_PER_LETTER: Record<Difficulty, number> = { easy: 640, hard: 300, medium: 440 };
const REACTION_MS = 700;

/** How long the CPU takes to "type" a word. */
export function cpuTypingTime(word: string, difficulty: Difficulty): number {
  return REACTION_MS + word.length * MS_PER_LETTER[difficulty] * randomBetween(0.8, 1.25);
}

/** Does the typed text still match the start of the word? */
export const acceptsInput = (word: string, typed: string): boolean => word.startsWith(typed);
