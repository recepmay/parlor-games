import { describe, expect, it } from 'vitest';

import { fitsPlayerCount, ONLINE_GAMES, pickRandomOnlineGame, seatRangeOf } from './online-games';

const gameNamed = (slug: string) => {
  const game = ONLINE_GAMES.find((candidate) => candidate.slug === slug);
  if (!game) throw new Error(`${slug} is not an online game`);
  return game;
};

describe('online games', () => {
  it('lists turn games and score games', () => {
    const slugs = ONLINE_GAMES.map((game) => game.slug);

    expect(slugs).toContain('tic-tac-toe');
    expect(slugs).toContain('flappy-bird');
    expect(slugs).not.toContain('sudoku');
  });

  it('seats two people in a turn game and up to the room capacity in a score game', () => {
    expect(seatRangeOf(gameNamed('tic-tac-toe'))).toEqual({ maxSeats: 2, minSeats: 2 });
    expect(seatRangeOf(gameNamed('flappy-bird')).maxSeats).toBeGreaterThan(2);
  });

  it('says whether a number of players fits a game', () => {
    expect(fitsPlayerCount(gameNamed('tic-tac-toe'), 3)).toBe(false);
    expect(fitsPlayerCount(gameNamed('flappy-bird'), 3)).toBe(true);
    expect(fitsPlayerCount(gameNamed('flappy-bird'), 1)).toBe(false);
  });

  it('picks a random game that two people can play', () => {
    expect(pickRandomOnlineGame(() => 0)?.slug).toBe(ONLINE_GAMES[0]?.slug);
    expect(pickRandomOnlineGame(() => 0.999)).toBeDefined();
  });
});
