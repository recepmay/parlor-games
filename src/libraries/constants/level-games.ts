import type { GameSlug } from '@/libraries/constants/games';
import type { Difficulty, Level } from '@/types/game';

/**
 * Games whose difficulty is about their content (questions, words, countries), so they offer five
 * levels, from very easy to very hard. Every other game with a difficulty keeps easy, medium and hard.
 */
export const LEVEL_GAME_SLUGS = [
  'capitals',
  'emoji-cinema',
  'fill-the-word',
  'flag-quiz',
  'hangman',
  'landmark-pin',
  'map-hunt',
  'scramble',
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
