import type { Difficulty } from '@/types/game';

import { randomBetween } from '@/libraries/utilities/game/random';

/** Lead (in words) at which the loser is pulled into the mud. */
export const WINNING_LEAD = 3;

/** Time allowed per word. */
export const WORD_TIME_MS = 8000;

/**
 * Tug-of-war position: positive = you are ahead, negative = the CPU is.
 * Each word is a race; the winner of the word pulls the rope one step their way.
 * Reaching ±WINNING_LEAD ends the match.
 */
export function pull(position: number, winner: 'cpu' | 'none' | 'you'): number {
  if (winner === 'none') return position;
  const next = position + (winner === 'you' ? 1 : -1);

  return Math.max(-WINNING_LEAD, Math.min(WINNING_LEAD, next));
}

export const loserAt = (position: number): 'cpu' | 'you' | null =>
  position >= WINNING_LEAD ? 'cpu' : position <= -WINNING_LEAD ? 'you' : null;

/** `loserAt()` returns who is pulled into the mud, so who loses. */

const MS_PER_LETTER: Record<Difficulty, number> = { easy: 640, hard: 300, medium: 440 };
const REACTION_MS = 700;

/** How long the CPU takes to "type" a word. */
export function cpuTypingTime(word: string, difficulty: Difficulty): number {
  return REACTION_MS + word.length * MS_PER_LETTER[difficulty] * randomBetween(0.8, 1.25);
}

/** Does the typed text still match the start of the word? */
export const acceptsInput = (word: string, typed: string): boolean => word.startsWith(typed);
