import { describe, expect, it } from 'vitest';

import { GAME_SLUGS, GAMES, getGame, hasLevels } from './games';

describe('the list of games', () => {
  it('describes every slug exactly once', () => {
    expect(GAMES.map((game) => game.slug).sort()).toEqual([...GAME_SLUGS].sort());
  });

  it('gives every game at least one way to play, without doubles', () => {
    const broken = GAMES.filter(
      (game) => game.modes.length === 0 || new Set(game.modes).size !== game.modes.length
    );

    expect(broken).toEqual([]);
  });

  it('ranks the scores of every game that a party can play', () => {
    const unranked = GAMES.filter(
      (game) => game.modes.includes('party') && game.scoreRanking === undefined
    );

    expect(unranked.map((game) => game.slug)).toEqual([]);
  });

  it('finds a game by its slug, and nothing for another word', () => {
    expect(getGame('mancala')?.slug).toBe('mancala');
    expect(getGame('no-such-game')).toBeUndefined();
  });

  it('has no levels when only the strength of the CPU has them', () => {
    const game = GAMES.find((candidate) => candidate.soloHasNoLevels);
    if (!game) throw new Error('No game with levels for the CPU only');

    expect(hasLevels(game, 'solo')).toBe(false);
    expect(hasLevels(game, 'cpu')).toBe(true);
  });
});
