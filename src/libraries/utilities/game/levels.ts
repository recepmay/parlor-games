import type { Difficulty, Level } from '@/types/game';

import { type FreshMemory, orderFresh, rememberDealt } from './fresh-picks';
import { sample } from './random';

/** Content entries can carry a `level` so each difficulty draws from its own slice of a data set. */
export interface Leveled {
  level?: string;
}

/** The levels to top up from when a level has too few entries, nearest first. */
const NEIGHBOURS: Record<Level, readonly Level[]> = {
  easy: ['medium', 'veryEasy', 'hard', 'veryHard'],
  hard: ['medium', 'veryHard', 'easy', 'veryEasy'],
  medium: ['easy', 'hard', 'veryEasy', 'veryHard'],
  veryEasy: ['easy', 'medium', 'hard', 'veryHard'],
  veryHard: ['hard', 'medium', 'easy', 'veryEasy'],
};

/** A level first, then the others from nearest to furthest. Games draw from them in this order. */
export const levelsByDistance = (level: Level): readonly Level[] => [level, ...NEIGHBOURS[level]];

/**
 * Picks `count` items for a difficulty: its own level first, topped up from the nearest levels
 * only if the data set is too small, so a short list never leaves a round empty.
 * With a `memory`, items this player has not been dealt before come first inside each level.
 */
export function sampleForLevel<T extends Leveled>(
  items: readonly T[],
  count: number,
  difficulty: Level,
  memory?: FreshMemory<T>
): T[] {
  const drawFromLevel = (level: Level, wanted: number): T[] => {
    const inLevel = items.filter((item) => item.level === level);

    return memory ? orderFresh(memory, inLevel).slice(0, wanted) : sample(inLevel, wanted);
  };

  const picked = drawFromLevel(difficulty, count);

  for (const level of NEIGHBOURS[difficulty]) {
    if (picked.length >= count) break;
    picked.push(...drawFromLevel(level, count - picked.length));
  }

  if (memory) rememberDealt(memory, picked);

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

const LEVEL_POSITION: Record<Level, number> = {
  easy: 1,
  hard: 3,
  medium: 2,
  veryEasy: 0,
  veryHard: 4,
};

const LEVEL_COUNT = 5;

/**
 * Words for one of five levels: the list is sorted by length and cut into five equal slices, so
 * very easy gets the shortest words and very hard the longest, however long the list is.
 * Ties keep their order in the list, so every level always has words to draw from.
 */
export function wordsForTier(words: readonly string[], level: Level): string[] {
  if (words.length < LEVEL_COUNT) return [...words];

  const sorted = words
    .map((word, index) => ({ index, word }))
    .sort((first, second) => first.word.length - second.word.length || first.index - second.index)
    .map((entry) => entry.word);

  const sliceSize = sorted.length / LEVEL_COUNT;
  const start = Math.floor(LEVEL_POSITION[level] * sliceSize);
  const end = Math.floor((LEVEL_POSITION[level] + 1) * sliceSize);

  return sorted.slice(start, end);
}
