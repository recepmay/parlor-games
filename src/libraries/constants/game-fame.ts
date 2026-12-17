import type { GameSlug } from '@/libraries/constants/games';

/** Games almost everyone has played. They open the catalog. */
const WELL_KNOWN_SLUGS: readonly GameSlug[] = [
  'tic-tac-toe',
  'rock-paper-scissors',
  'hangman',
  'snake-run',
  'game-2048',
  'minesweeper',
  'sudoku',
  'memory-match',
  'pong',
  'flappy-bird',
  'dino-runner',
  'space-invaders',
  'pac-man',
  'battleship',
  'checkers',
  'four-in-a-row',
  'reversi',
  'mastermind',
  'brick-breaker',
  'simon-says',
  'fifteen-puzzle',
  'five-letters',
  'trivia-quiz',
  'jigsaw',
  'mancala',
  'dots-and-boxes',
];

/** Games many people know, or that follow a familiar idea. They come after the well-known ones. */
const FAMILIAR_SLUGS: readonly GameSlug[] = [
  'piano-tiles',
  'air-hockey',
  'penalty-shootout',
  'higher-or-lower',
  'color-switch',
  'cross-the-road',
  'helicopter-escape',
  'flag-quiz',
  'capitals',
  'word-hunt',
  'scramble',
  'nonogram',
  'five-in-a-row',
  'hot-potato',
  'guess-the-number',
  'true-or-false',
  'reaction-test',
  'lights-out',
  'nim',
  'tangram',
  'spot-the-difference',
  'traffic-jam',
  'color-flood',
  'catapult',
  'categories',
  'word-chain',
  'which-is-more',
  'top-answer',
];

/** How well known a game is: 0 for the best known, 2 for the most unusual. */
export type FameTier = 0 | 1 | 2;

export function fameTierOf(slug: GameSlug): FameTier {
  if (WELL_KNOWN_SLUGS.includes(slug)) return 0;
  if (FAMILIAR_SLUGS.includes(slug)) return 1;
  return 2;
}
