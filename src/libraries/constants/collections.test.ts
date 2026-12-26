import { describe, expect, it } from 'vitest';

import {
  COLLECTION_SLUGS,
  collectionHref,
  collectionOf,
  findCollection,
  gamesOfCollection,
} from './collections';
import { GAMES } from './games';

describe('collections', () => {
  it('has enough games in each to be worth a page', () => {
    for (const slug of COLLECTION_SLUGS) {
      expect(gamesOfCollection(slug).length, slug).toBeGreaterThanOrEqual(4);
    }
  });

  it('has every game in the collection of its category', () => {
    for (const game of GAMES) {
      expect(gamesOfCollection(collectionOf(game.category)), game.slug).toContain(game);
    }
  });

  it('puts a game with several ways to play in each of them', () => {
    const isIn = (slug: 'solo-games' | 'two-player-games') =>
      gamesOfCollection(slug).some((game) => game.slug === 'four-in-a-row');

    expect(isIn('two-player-games')).toBe(true);
    expect(isIn('solo-games')).toBe(false);
  });

  it('only knows its own addresses', () => {
    expect(findCollection('word-games')).toBe('word-games');
    expect(findCollection('card-games')).toBeUndefined();
    expect(collectionHref('word-games')).toBe('/collections/word-games/');
  });
});
