import { GAMES, type GameSlug, getGame } from '@/libraries/constants/games';

const SIMILAR_COUNT = 4;

/**
 * The games that follow this one among those of the same category. Going on from the game itself,
 * rather than always taking the first ones, leads through the whole category in the end. The smallest
 * category has too few games, and is filled up with others.
 */
export function similarGames(slug: GameSlug, count = SIMILAR_COUNT): GameSlug[] {
  const category = getGame(slug)?.category;
  const sameKind = GAMES.filter((game) => game.category === category).map((game) => game.slug);
  const position = sameKind.indexOf(slug);
  const others = GAMES.filter((game) => game.category !== category).map((game) => game.slug);

  return [
    ...sameKind.slice(position + 1),
    ...sameKind.slice(0, position),
    ...others.slice(position),
  ].slice(0, count);
}
