import type { GameSlug } from '@/libraries/constants/games';
import type { Difficulty, Level } from '@/types/game';

/**
 * Games with five levels, from very easy to very hard: the ones whose difficulty is about their
 * content (questions, words, countries), and the arcade games, where it is about speed and room.
 * Every other game with a difficulty has a computer opponent or a puzzle, and keeps three.
 */
export const LEVEL_GAME_SLUGS = [
  'ball-and-bricks',
  'capitals',
  'catch-it',
  'color-gates',
  'busy-crossing',
  'desert-dash',
  'emoji-cinema',
  'endless-jumper',
  'falling-colors',
  'fill-the-word',
  'flag-quiz',
  'gap-glider',
  'hangman',
  'helicopter-escape',
  'landmark-pin',
  'map-hunt',
  'crumb-chase',
  'tap-the-tiles',
  'scramble',
  'snake-run',
  'saucer-storm',
  'target-hunter',
  'trivia-quiz',
  'true-or-false',
] as const satisfies readonly GameSlug[];

export type LevelGameSlug = (typeof LEVEL_GAME_SLUGS)[number];

export const hasFiveLevels = (slug: GameSlug): slug is LevelGameSlug =>
  (LEVEL_GAME_SLUGS as readonly string[]).includes(slug);

/** Games with three levels get the nearest one, in case a five-level choice is ever passed on. */
export function toDifficulty(level: Level): Difficulty {
  if (level === 'veryEasy') return 'easy';
  if (level === 'veryHard') return 'hard';

  return level;
}
