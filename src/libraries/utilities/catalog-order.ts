import type { GameMeta } from '@/libraries/constants/games';

import { fameTierOf } from '@/libraries/constants/game-fame';
import { spreadByCategory } from '@/libraries/utilities/spread-by-category';

/**
 * The order the whole catalog is shown in: the best-known games first, then the familiar ones, then
 * the unusual ones. Inside each group the categories are scattered, so no colour clusters.
 */
export function orderForCatalog(games: readonly GameMeta[]): GameMeta[] {
  return ([0, 1, 2] as const).flatMap((tier) =>
    spreadByCategory(
      games.filter((game) => fameTierOf(game.slug) === tier),
      (game) => game.category
    )
  );
}
