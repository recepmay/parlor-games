import { type GameSlug, getGame } from '@/libraries/constants/games';

import { similarGames } from './similar-games';

const SUGGESTION_COUNT = 4;

/**
 * Games somebody has not played yet, like the ones they play. `playedSlugs` has the most telling game
 * first. Every game brings one suggestion in turn, so that one habit does not fill the whole list.
 */
export function suggestGames(
  playedSlugs: readonly GameSlug[],
  knownSlugs: readonly GameSlug[] = playedSlugs
): readonly GameSlug[] {
  const known = new Set(knownSlugs);

  const lists = playedSlugs.map((slug) =>
    similarGames(slug, Infinity).filter(
      (similar) => !known.has(similar) && getGame(similar)?.category === getGame(slug)?.category
    )
  );

  const longest = Math.max(0, ...lists.map((list) => list.length));

  const inTurns = Array.from({ length: longest }, (_, place) =>
    lists.flatMap((list) => list[place] ?? [])
  ).flat();

  return [...new Set(inTurns)].slice(0, SUGGESTION_COUNT);
}
