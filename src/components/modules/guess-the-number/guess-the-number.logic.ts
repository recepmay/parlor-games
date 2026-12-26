import type { Difficulty } from '@/types/game';

import { randomInt } from '@/libraries/utilities/game/random';

export type GuessAttempt = { error: GuessError; ok: false } | { ok: true; state: GuessState };
export type GuessError = 'invalid' | 'out-of-range' | 'repeated';

export type GuessHint = 'correct' | 'higher' | 'lower';

export interface GuessRecord {
  hint: GuessHint;
  value: number;
}

export interface GuessState {
  guesses: readonly GuessRecord[];
  /** The largest number that the hints so far still allow. */
  highestPossible: number;
  /** The smallest number that the hints so far still allow. */
  lowestPossible: number;
  range: NumberRange;
  secret: number;
  status: 'playing' | 'won';
}

export interface NumberRange {
  highest: number;
  lowest: number;
}

export const RANGES: Record<Difficulty, NumberRange> = {
  easy: { highest: 50, lowest: 1 },
  hard: { highest: 1000, lowest: 1 },
  medium: { highest: 100, lowest: 1 },
};

/** The fewest guesses that always finds the secret in a range: halve the range each time. */
export function bestPossibleGuesses(range: NumberRange): number {
  return Math.ceil(Math.log2(range.highest - range.lowest + 2));
}

/** Starts a game. The secret is injectable so that tests can be deterministic. */
export function createGuessGame(
  range: NumberRange,
  secret = randomInt(range.lowest, range.highest + 1)
): GuessState {
  return {
    guesses: [],
    highestPossible: range.highest,
    lowestPossible: range.lowest,
    range,
    secret,
    status: 'playing',
  };
}

/** Checks one guess against the secret and returns the next state, or why the guess was refused. */
export function makeGuess(state: GuessState, rawInput: string): GuessAttempt {
  if (state.status === 'won') return { error: 'invalid', ok: false };
  const value = parseGuess(rawInput);
  if (value === null) return { error: 'invalid', ok: false };

  if (value < state.range.lowest || value > state.range.highest) {
    return { error: 'out-of-range', ok: false };
  }

  if (state.guesses.some((record) => record.value === value)) {
    return { error: 'repeated', ok: false };
  }

  const hint = hintFor(value, state.secret);

  return {
    ok: true,
    state: {
      ...state,
      guesses: [...state.guesses, { hint, value }],
      highestPossible:
        hint === 'lower' ? Math.min(state.highestPossible, value - 1) : state.highestPossible,
      lowestPossible:
        hint === 'higher' ? Math.max(state.lowestPossible, value + 1) : state.lowestPossible,
      status: hint === 'correct' ? 'won' : 'playing',
    },
  };
}

/** Whole numbers only. Anything else, including an empty field, is not a guess. */
export function parseGuess(rawInput: string): null | number {
  const trimmed = rawInput.trim();

  return /^\d{1,9}$/.test(trimmed) ? Number(trimmed) : null;
}

function hintFor(value: number, secret: number): GuessHint {
  if (value === secret) return 'correct';

  return value < secret ? 'higher' : 'lower';
}
