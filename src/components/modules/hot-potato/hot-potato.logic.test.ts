import { describe, expect, it } from 'vitest';

import {
  advance,
  burnedShare,
  createMatch,
  fuseFromRandom,
  MAXIMUM_FUSE_SECONDS,
  MINIMUM_FUSE_SECONDS,
  nextRound,
  pass,
  PASS_COOLDOWN_MILLISECONDS,
  type PotatoState,
  ROUNDS,
  roundsWon,
  startRound,
  winnerOf,
} from './hot-potato.logic';

const running = (random = 0): PotatoState => startRound(createMatch(), random);
const afterCooldown = (state: PotatoState) => advance(state, PASS_COOLDOWN_MILLISECONDS);

describe('the fuse', () => {
  it('is a random length between the minimum and the maximum', () => {
    expect(fuseFromRandom(0)).toBe(MINIMUM_FUSE_SECONDS * 1000);
    expect(fuseFromRandom(0.999999)).toBeLessThanOrEqual(MAXIMUM_FUSE_SECONDS * 1000);
    expect(fuseFromRandom(0.5)).toBeGreaterThan(fuseFromRandom(0.1));
  });
});

describe('starting a round', () => {
  it('lights the fuse and gives the potato to player 1 in the first round', () => {
    const state = running(0.5);

    expect(state.phase).toBe('running');
    expect(state.holder).toBe(1);
    expect(state.fuseMilliseconds).toBe(fuseFromRandom(0.5));
  });

  it('alternates who starts with the potato', () => {
    let state = advance(running(), 1e6);
    state = startRound(nextRound(state), 0);

    expect(state.round).toBe(2);
    expect(state.holder).toBe(2);
  });

  it('only starts from the ready phase', () => {
    const state = running();

    expect(startRound(state, 0.9)).toBe(state);
  });
});

describe('passing', () => {
  it('hands the potato to the other player', () => {
    const state = pass(afterCooldown(running()), 1);

    expect(state.holder).toBe(2);
    expect(state.passes).toBe(1);
  });

  it('ignores a player who does not hold it', () => {
    const state = afterCooldown(running());

    expect(pass(state, 2)).toBe(state);
  });

  it('waits a moment after receiving before it can be passed on', () => {
    let state = pass(afterCooldown(running()), 1);
    expect(pass(state, 2)).toBe(state);

    state = afterCooldown(state);
    expect(pass(state, 2).holder).toBe(1);
  });

  it('cannot be passed before the round starts or after it ends', () => {
    const ready = createMatch();
    expect(pass(ready, 1)).toBe(ready);

    const boom = advance(running(), 1e6);
    expect(pass(boom, 1)).toBe(boom);
  });
});

describe('the explosion', () => {
  it('makes the holder lose the round when the fuse runs out', () => {
    const state = advance(running(), 1e6);

    expect(state.phase).toBe('boom');
    expect(state.losers).toEqual([1]);
    expect(roundsWon(state, 2)).toBe(1);
    expect(roundsWon(state, 1)).toBe(0);
  });

  it('blames the player who holds the potato at that moment', () => {
    let state = pass(afterCooldown(running(0)), 1);
    state = advance(state, 1e6);

    expect(state.losers).toEqual([2]);
  });

  it('does not run on after exploding', () => {
    const state = advance(running(), 1e6);

    expect(advance(state, 1000)).toBe(state);
  });

  it('burns the fuse down by the time that passes', () => {
    let state = running(0);
    expect(burnedShare(state)).toBe(0);
    state = advance(state, (MINIMUM_FUSE_SECONDS * 1000) / 2);
    expect(burnedShare(state)).toBeCloseTo(0.5);
  });
});

describe('the match', () => {
  const playRound = (state: PotatoState) => advance(startRound(state, 0), 1e6);

  it('is played over the fixed number of rounds and then finished', () => {
    let state = createMatch();

    for (let round = 1; round <= ROUNDS; round++) {
      expect(state.round).toBe(round);
      state = nextRound(playRound(state));
    }

    expect(state.phase).toBe('finished');
    expect(state.losers).toHaveLength(ROUNDS);
  });

  it('is won by the player who won more rounds', () => {
    let state = createMatch();
    for (let round = 1; round <= ROUNDS; round++) state = nextRound(playRound(state));

    // Player 1 holds the potato in odd rounds, so loses three rounds and player 2 loses two.
    expect(roundsWon(state, 2)).toBe(3);
    expect(winnerOf(state)).toBe(2);
  });

  it('is a draw when both won the same number of rounds', () => {
    const state: PotatoState = { ...createMatch(), losers: [1, 2] };

    expect(winnerOf(state)).toBeNull();
  });

  it('only moves on after the round has ended', () => {
    const state = running();

    expect(nextRound(state)).toBe(state);
  });
});
