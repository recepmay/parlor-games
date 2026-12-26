import { describe, expect, it } from 'vitest';

import { GAMES, getGame } from '@/libraries/constants/games';

import { similarGames } from './similar-games';

describe('similarGames', () => {
  it('names four other games for every game', () => {
    for (const { slug } of GAMES) {
      const similar = similarGames(slug);

      expect(new Set(similar).size, slug).toBe(4);
      expect(similar).not.toContain(slug);
    }
  });

  it('stays with the same kind of game', () => {
    expect(similarGames('kings').map((slug) => getGame(slug)?.category)).toEqual(
      Array.from({ length: 4 }, () => 'brain')
    );
  });
});
