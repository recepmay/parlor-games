import type { Difficulty } from '@/types/game';

import { randomInt } from '@/libraries/utilities/game/random';

/** Every peg colour that can appear in a code. Harder levels use more of them. */
export const PEG_COLORS = [
  'red',
  'blue',
  'green',
  'yellow',
  'purple',
  'orange',
  'pink',
  'white',
] as const;

export interface Feedback {
  /** Right colour in the right position. */
  exact: number;
  /** Right colour, wrong position. */
  misplaced: number;
}

export type PegColor = (typeof PEG_COLORS)[number];

export interface Setup {
  attempts: number;
  colors: number;
  length: number;
}

export const SETUPS: Record<Difficulty, Setup> = {
  easy: { attempts: 10, colors: 5, length: 4 },
  hard: { attempts: 8, colors: 8, length: 5 },
  medium: { attempts: 8, colors: 6, length: 4 },
};

/** Colours may repeat in a code, as in the classic game. */
export function createSecret(setup: Setup): PegColor[] {
  return Array.from(
    { length: setup.length },
    () => PEG_COLORS[randomInt(0, setup.colors)] as PegColor
  );
}

export function isSolved(feedback: Feedback, setup: Setup): boolean {
  return feedback.exact === setup.length;
}

export function paletteFor(setup: Setup): readonly PegColor[] {
  return PEG_COLORS.slice(0, setup.colors);
}

/**
 * Score a guess against the secret. Exact matches are counted first and removed, then the
 * remaining colours are matched by count, so a repeated colour is never counted twice.
 */
export function scoreGuess(secret: readonly PegColor[], guess: readonly PegColor[]): Feedback {
  if (secret.length !== guess.length) throw new Error('A guess must be as long as the code');
  let exact = 0;
  const secretLeft = new Map<PegColor, number>();
  const guessLeft = new Map<PegColor, number>();
  guess.forEach((color, index) => {
    const secretColor = secret[index] as PegColor;

    if (color === secretColor) {
      exact++;

      return;
    }

    secretLeft.set(secretColor, (secretLeft.get(secretColor) ?? 0) + 1);
    guessLeft.set(color, (guessLeft.get(color) ?? 0) + 1);
  });
  let misplaced = 0;
  guessLeft.forEach((count, color) => {
    misplaced += Math.min(count, secretLeft.get(color) ?? 0);
  });

  return { exact, misplaced };
}
