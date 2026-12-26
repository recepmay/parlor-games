import type { Level, Outcome } from '@/types/game';

import { MAX_STARS } from './stars';

const LOSSES_BEFORE_AN_EASIER_LEVEL = 3;

export interface LevelSuggestionOptions {
  level: Level;
  /** The levels of the game, the easiest first. */
  levels: readonly Level[];
  lossesInARow: number;
  outcome: Outcome;
  stars: number;
}

/**
 * The level that fits better than the one just played: a harder one after a win while there are stars
 * to win, an easier one when it keeps going wrong. Null when the level is fine as it is.
 */
export function suggestLevel({
  level,
  levels,
  lossesInARow,
  outcome,
  stars,
}: LevelSuggestionOptions): Level | null {
  const position = levels.indexOf(level);
  if (outcome === 'win' && stars < MAX_STARS) return levels[position + 1] ?? null;

  if (outcome === 'lose' && lossesInARow >= LOSSES_BEFORE_AN_EASIER_LEVEL) {
    return levels[position - 1] ?? null;
  }

  return null;
}
