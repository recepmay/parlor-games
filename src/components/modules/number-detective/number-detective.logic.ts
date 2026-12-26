import type { Difficulty } from '@/types/game';

import { pick, randomInt } from '@/libraries/utilities/game/random';

export const ROUNDS = 10;
export const LIVES = 3;
export const SEQUENCE_LENGTH = 6;

export type PatternKind =
  'add' | 'alternating' | 'fibonacci' | 'growing' | 'multiply' | 'square' | 'subtract';

export interface Question {
  /** The answer to the question: the value of the hidden term. */
  answer: number;
  hiddenIndex: number;
  kind: PatternKind;
  /** The whole sequence, including the term that is hidden from the player. */
  terms: number[];
}

/** Patterns open up as the player gets further. Each tier adds to the one before. */
export const KINDS_BY_TIER: readonly (readonly PatternKind[])[] = [
  ['add', 'subtract'],
  ['add', 'subtract', 'multiply'],
  ['add', 'subtract', 'multiply', 'square'],
  ['multiply', 'square', 'growing', 'alternating', 'fibonacci'],
];

const START_TIER: Record<Difficulty, number> = { easy: 0, hard: 2, medium: 1 };
const ROUNDS_PER_TIER = 3;
const FIRST_HIDDEN_INDEX = 2;
const BASE_POINTS = 100;
const POINTS_PER_ROUND = 10;

export const lastTier = KINDS_BY_TIER.length - 1;

/** The full sequence for a pattern. `tier` makes the numbers a little bigger. */
export function buildSequence(kind: PatternKind, length: number, tier: number): number[] {
  const indexes = Array.from({ length }, (_, index) => index);

  switch (kind) {
    case 'add': {
      const start = randomInt(1, 10 + tier * 10);
      const step = randomInt(2, 6 + tier * 2);

      return indexes.map((index) => start + step * index);
    }

    case 'alternating': {
      const rise = randomInt(3, 10);
      const fall = randomInt(1, rise);
      const terms = [randomInt(2, 12)];
      for (let index = 1; index < length; index++)
        terms.push((terms[index - 1] as number) + (index % 2 === 1 ? rise : -fall));

      return terms;
    }

    case 'fibonacci': {
      const terms = [randomInt(1, 5), randomInt(1, 6)];
      for (let index = 2; index < length; index++)
        terms.push((terms[index - 1] as number) + (terms[index - 2] as number));

      return terms;
    }

    case 'growing': {
      const firstStep = randomInt(1, 5);
      const growth = randomInt(1, 3);
      const terms = [randomInt(1, 10)];
      for (let index = 1; index < length; index++)
        terms.push((terms[index - 1] as number) + firstStep + growth * (index - 1));

      return terms;
    }

    case 'multiply': {
      const start = randomInt(1, 5);
      const ratio = randomInt(2, 4);

      return indexes.map((index) => start * ratio ** index);
    }

    case 'square': {
      const first = randomInt(1, 7);
      const shift = tier >= lastTier ? pick([-1, 1, 2]) : 0;

      return indexes.map((index) => (first + index) ** 2 + shift);
    }

    case 'subtract': {
      const step = randomInt(2, 6 + tier * 2);
      const start = step * length + randomInt(5, 30);

      return indexes.map((index) => start - step * index);
    }
  }
}

/** A question for a round (counted from 0): a sequence of the right level with one term hidden. */
export function createQuestion(round: number, difficulty: Difficulty): Question {
  const tier = tierFor(round, difficulty);
  const kind = pick(KINDS_BY_TIER[tier] as readonly PatternKind[]);
  const terms = buildSequence(kind, SEQUENCE_LENGTH, tier);
  const hiddenIndex = randomInt(FIRST_HIDDEN_INDEX, SEQUENCE_LENGTH);

  return { answer: terms[hiddenIndex] as number, hiddenIndex, kind, terms };
}

/** A whole number typed by the player, or null if the text is not one. */
export function parseAnswer(text: string): null | number {
  const trimmed = text.trim();

  return /^-?\d+$/.test(trimmed) ? Number(trimmed) : null;
}

/** Points for a right answer. Later rounds are worth more and a hint halves the reward. */
export function pointsFor(round: number, usedHint: boolean): number {
  const full = BASE_POINTS + round * POINTS_PER_ROUND;

  return usedHint ? Math.floor(full / 2) : full;
}

/** How advanced the pattern is for a round (counted from 0), rising as the run goes on. */
export function tierFor(round: number, difficulty: Difficulty): number {
  return Math.min(lastTier, START_TIER[difficulty] + Math.floor(round / ROUNDS_PER_TIER));
}
