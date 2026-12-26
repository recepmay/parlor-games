import { describe, expect, it } from 'vitest';

import { agreeOnGame, QUEUE_PLACES, queueCodeFor } from './matchmaking';
import { ONLINE_GAMES } from './online-games';
import { parseRoomCode } from './room-code';

describe('queueCodeFor', () => {
  it('gives every place its own valid room code', () => {
    const codes = Array.from({ length: QUEUE_PLACES }, (_, place) => queueCodeFor(place));

    expect(codes.every((code) => parseRoomCode(code) === code)).toBe(true);
    expect(new Set(codes).size).toBe(QUEUE_PLACES);
  });

  it('has a place for somebody waiting for each game', () => {
    expect(QUEUE_PLACES).toBeGreaterThan(ONLINE_GAMES.length);
  });
});

describe('agreeOnGame', () => {
  it('plays the game both want', () => {
    expect(agreeOnGame('crumb-chase', 'crumb-chase')?.gameSlug).toBe('crumb-chase');
  });

  it('plays the one game that was asked for when the other person wants any game', () => {
    expect(agreeOnGame(null, 'tic-tac-toe')?.gameSlug).toBe('tic-tac-toe');
    expect(agreeOnGame('tic-tac-toe', null)?.gameSlug).toBe('tic-tac-toe');
  });

  it('picks a game when nobody asked for one', () => {
    expect(agreeOnGame(null, null, () => 0)?.gameSlug).toBeTruthy();
  });

  it('does not pair people who want different games, or a game that is not there', () => {
    expect(agreeOnGame('crumb-chase', 'tic-tac-toe')).toBeNull();
    expect(agreeOnGame(null, 'no-such-game')).toBeNull();
  });
});
