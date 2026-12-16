import type { Difficulty } from '@/types/game';

import { sample } from './random';

/** Content entries can carry a `level` so each difficulty draws from its own slice of a data set. */
export interface Leveled {
  level?: string;
}

const NEIGHBOURS: Record<Difficulty, readonly Difficulty[]> = {
  easy: ['medium', 'hard'],
  hard: ['medium', 'easy'],
  medium: ['easy', 'hard'],
};

/**
 * Picks `count` items for a difficulty: its own level first, topped up from the nearest levels
 * only if the data set is too small, so a short list never leaves a round empty.
 */
export function sampleForLevel<T extends Leveled>(
  items: readonly T[],
  count: number,
  difficulty: Difficulty
): T[] {
  const picked = sample(
    items.filter((item) => item.level === difficulty),
    count
  );
  for (const level of NEIGHBOURS[difficulty]) {
    if (picked.length >= count) break;
    picked.push(
      ...sample(
        items.filter((item) => item.level === level),
        count - picked.length
      )
    );
  }
  return picked;
}

/**
 * Words for a difficulty by length: up to `easyMax` letters is easy, up to `mediumMax` is medium, longer is hard.
 * Falls back to the whole list when a short list has nothing in the band.
 */
export function wordsForLevel(
  words: readonly string[],
  difficulty: Difficulty,
  easyMax: number,
  mediumMax: number
): string[] {
  const band = words.filter((word) =>
    difficulty === 'easy'
      ? word.length <= easyMax
      : difficulty === 'medium'
        ? word.length > easyMax && word.length <= mediumMax
        : word.length > mediumMax
  );
  return band.length > 0 ? band : [...words];
}
