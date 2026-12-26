import type { Level } from '@/types/game';

import { type GameMeta, GAMES } from '@/libraries/constants/games';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';

export const STARS_KEY = 'bentolino:stars';
export const MAX_STARS = 3;

const STARS_BY_LEVEL: Record<Level, number> = {
  easy: 1,
  hard: 3,
  medium: 2,
  veryEasy: 1,
  veryHard: 3,
};

/** The wins needed for one, two and three stars in a game that is always equally hard. */
const WINS_FOR_STARS = [1, 3, 5];

export interface StarAward {
  earlier: number;
  now: number;
}

/** Stars by game slug. A game without an entry has none. */
export type StarsByGame = Readonly<Record<string, number>>;

/** The stars of a game. A win from before there were stars is worth one. */
export const countStars = (kept: number | undefined, wins: number): number =>
  Math.max(kept ?? 0, wins > 0 ? 1 : 0);

/** Keeps the stars of a win, and tells what the game had before. Stars are never lost. */
export function awardStars(slug: string, stars: number, earlierWins = 0): StarAward {
  const all = parseStars(readStoredText(STARS_KEY));
  const earlier = countStars(all[slug], earlierWins);
  const now = Math.max(earlier, stars);
  if (now !== all[slug]) writeStoredText(STARS_KEY, JSON.stringify({ ...all, [slug]: now }));

  return { earlier, now };
}

/** Stars are a goal of one person, so a game that always needs others has none. */
export const canHaveStars = (game: GameMeta): boolean =>
  game.modes.includes('solo') || game.modes.includes('cpu');

/** The easiest level that brings another star, or null when a first win or nothing is needed. */
export const levelForNextStar = (stars: number): 'hard' | 'medium' | null =>
  stars === 1 ? 'medium' : stars === 2 ? 'hard' : null;

export function parseStars(text: string): StarsByGame {
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, number] =>
          Number.isInteger(entry[1]) && entry[1] >= 1 && entry[1] <= MAX_STARS
      )
    );
  } catch {
    return {};
  }
}

export function starsForWin({
  hasDifficulty,
  level,
  wins,
}: {
  hasDifficulty: boolean;
  level: Level;
  /** All wins in this game, with the one that was just made. */
  wins: number;
}): number {
  if (hasDifficulty) return STARS_BY_LEVEL[level];

  return WINS_FOR_STARS.filter((needed) => wins >= needed).length;
}

export const STAR_TOTAL = GAMES.filter(canHaveStars).length * MAX_STARS;
