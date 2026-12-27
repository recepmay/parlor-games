import type { GameSlug } from '@/libraries/constants/games';
import type { GameResult, Level } from '@/types/game';

import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';

export const BEST_TIME_PREFIX = 'bentolino:best-time:';

/** From the smallest to the largest grid that any game offers. */
const GRID_SIDES = [5, 6, 7, 8, 9, 10] as const;

/**
 * The games that report how many seconds they took. The jigsaw, the tangram and the vanishing maze show
 * a best time of their own beside the board.
 */
const TIMED_GAMES: readonly GameSlug[] = [
  'arrows',
  'fifteen-puzzle',
  'find-the-pairs',
  'kings',
  'minesweeper',
  'nonogram',
  'shikaku',
  'sudoku',
  'train-tracks',
];

export interface TimedRun {
  /** For a game with a choice of grids: the number of squares along a side. */
  gridSize?: number;
  /** Left out for a game without levels. */
  level?: Level;
  slug: GameSlug;
}

/** What a finished run says about the time: the best before it, and whether it was beaten. */
export interface TimeVerdict {
  earlier: null | number;
  isBeaten: boolean;
}

/** Only times of the same level and the same grid can be compared. */
export const timeNameOf = ({ gridSize, level, slug }: TimedRun): string =>
  [slug, level, gridSize].filter((part) => part !== undefined).join('-');

export function readBestTime(name: string): null | number {
  const seconds = Number(readStoredText(`${BEST_TIME_PREFIX}${name}`));

  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

export const keepBestTime = (name: string, seconds: number) =>
  writeStoredText(`${BEST_TIME_PREFIX}${name}`, String(seconds));

/** Whether the time of this result is one to compare. With help, it says nothing about the player. */
const hasOwnTime = (result: GameResult): result is GameResult & { seconds: number } =>
  result.outcome === 'win' &&
  !result.isAssisted &&
  result.seconds !== undefined &&
  result.seconds > 0;

/** Compares a finished run with the best one, and keeps it when it is better. */
export function judgeTime(result: GameResult, run: TimedRun): null | TimeVerdict {
  if (!hasOwnTime(result)) return null;
  const name = timeNameOf({ ...run, gridSize: result.gridSize });
  const earlier = readBestTime(name);
  if (earlier === null || result.seconds < earlier) keepBestTime(name, result.seconds);

  return { earlier, isBeaten: earlier !== null && result.seconds < earlier };
}

/** The best times on one level: one for each grid that was solved, the smallest first, or only one. */
export const bestTimesOf = (run: Omit<TimedRun, 'gridSize'>) =>
  (TIMED_GAMES.includes(run.slug) ? [undefined, ...GRID_SIDES] : []).flatMap((gridSize) => {
    const seconds = readBestTime(timeNameOf({ ...run, gridSize }));

    return seconds === null ? [] : [{ gridSize, seconds }];
  });
