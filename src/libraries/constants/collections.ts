import type { PlayMode } from '@/types/game';

import { type Category, type GameMeta, GAMES } from './games';

/** Pages that show the games of one kind. The slug is the address, and the words people search for. */
export const COLLECTION_SLUGS = [
  'word-games',
  'brain-games',
  'reflex-games',
  'geography-games',
  'trivia-games',
  'mind-games',
  'two-player-games',
  'party-games',
  'online-games',
  'solo-games',
] as const;

export type CollectionSlug = (typeof COLLECTION_SLUGS)[number];

const COLLECTION_OF_CATEGORY: Readonly<Record<Category, CollectionSlug>> = {
  bluff: 'mind-games',
  brain: 'brain-games',
  quick: 'reflex-games',
  trivia: 'trivia-games',
  word: 'word-games',
  world: 'geography-games',
};

const MODE_OF_COLLECTION: Readonly<Partial<Record<CollectionSlug, PlayMode>>> = {
  'online-games': 'online',
  'party-games': 'party',
  'solo-games': 'solo',
  'two-player-games': 'local',
};

export const collectionOf = (category: Category): CollectionSlug =>
  COLLECTION_OF_CATEGORY[category];

export const collectionHref = (slug: CollectionSlug) => `/collections/${slug}/`;

export const findCollection = (slug: string): CollectionSlug | undefined =>
  COLLECTION_SLUGS.find((collection) => collection === slug);

export function gamesOfCollection(slug: CollectionSlug): GameMeta[] {
  const mode = MODE_OF_COLLECTION[slug];

  return GAMES.filter((game) =>
    mode ? game.modes.includes(mode) : collectionOf(game.category) === slug
  );
}
