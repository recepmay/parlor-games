import { describe, expect, it } from 'vitest';

import {
  activePlayers,
  createMatch,
  type FingerState,
  keyOf,
  MAX_PLAYERS,
  MAXIMUM_WAIT_MILLISECONDS,
  MIN_PLAYERS,
  MINIMUM_WAIT_MILLISECONDS,
  playerForKey,
  pressButton,
  ROUNDS_TO_WIN,
  showSignal,
  startRound,
  waitFromRandom,
} from './fastest-finger.logic';

/** Plays a round from the countdown to the signal. */
const toSignal = (state: FingerState): FingerState => showSignal(startRound(state, 0.5));

/** Plays a whole round that the given player wins. */
const winRound = (state: FingerState, player: number): FingerState =>
  pressButton(toSignal(state), player, 250);

/** Wins a round for the player, then starts the next one unless the match is over. */
const winRoundAndContinue = (state: FingerState, player: number): FingerState => {
  const won = winRound(state.phase === 'roundOver' ? startRound(state, 0.5) : state, player);
  return won;
};

describe('createMatch', () => {
  it('starts every player on zero and keeps the player count in range', () => {
    expect(createMatch(3).scores).toEqual([0, 0, 0]);
    expect(createMatch(1).playerCount).toBe(MIN_PLAYERS);
    expect(createMatch(9).playerCount).toBe(MAX_PLAYERS);
  });
});

describe('waitFromRandom', () => {
  it('stays inside the waiting range', () => {
    expect(waitFromRandom(0)).toBe(MINIMUM_WAIT_MILLISECONDS);
    expect(waitFromRandom(1)).toBeLessThan(MAXIMUM_WAIT_MILLISECONDS);
    expect(waitFromRandom(0.5)).toBe(3500);
  });
});

describe('a round', () => {
  it('moves from the countdown to the signal', () => {
    const waiting = startRound(createMatch(2), 0.2);
    expect(waiting.phase).toBe('waiting');
    expect(showSignal(waiting).phase).toBe('signal');
  });

  it('is won by the first player to press after the signal', () => {
    const state = winRound(createMatch(3), 2);

    expect(state.phase).toBe('roundOver');
    expect(state.scores).toEqual([0, 0, 1]);
    expect(state.outcome).toEqual({ earlyPlayers: [], winner: 2, winnerMilliseconds: 250 });
  });

  it('ignores a second press once the round is won', () => {
    const won = winRound(createMatch(2), 0);

    expect(pressButton(won, 1, 100)).toBe(won);
  });

  it('ignores presses when no round is running, and from players that do not exist', () => {
    const ready = createMatch(2);
    expect(pressButton(ready, 0, 100)).toBe(ready);

    const signal = toSignal(ready);
    expect(pressButton(signal, 5, 100)).toBe(signal);
    expect(pressButton(signal, -1, 100)).toBe(signal);
  });

  it('counts the rounds up only after a round was won', () => {
    let state = winRound(createMatch(2), 0);
    state = startRound(state, 0.5);

    expect(state.round).toBe(2);
    expect(state.phase).toBe('waiting');
  });
});

describe('false starts', () => {
  it('lock the player out of the round and cost them a point', () => {
    let state = winRound(createMatch(2), 0);
    state = startRound(state, 0.5);
    state = pressButton(state, 0, 0);

    expect(state.phase).toBe('waiting');
    expect(state.lockedOut).toEqual([0]);
    expect(state.scores).toEqual([0, 0]);
    expect(activePlayers(state)).toEqual([1]);
  });

  it('never take a score below zero', () => {
    const state = pressButton(startRound(createMatch(2), 0.5), 1, 0);

    expect(state.scores).toEqual([0, 0]);
  });

  it('leave the others to win the round, and the locked-out player cannot win it', () => {
    let state = pressButton(startRound(createMatch(3), 0.5), 0, 0);
    state = showSignal(state);

    expect(pressButton(state, 0, 100)).toBe(state);
    const won = pressButton(state, 1, 300);
    expect(won.scores).toEqual([0, 1, 0]);
    expect(won.outcome?.earlyPlayers).toEqual([0]);
  });

  it('void the round when every player presses early, and the same round is played again', () => {
    let state = startRound(createMatch(2), 0.5);
    state = pressButton(state, 0, 0);
    state = pressButton(state, 1, 0);

    expect(state.phase).toBe('roundOver');
    expect(state.outcome?.winner).toBeNull();

    const again = startRound(state, 0.5);
    expect(again.round).toBe(1);
    expect(again.lockedOut).toEqual([]);
  });
});

describe('the match', () => {
  it('is won by the first player with enough round wins', () => {
    let state = createMatch(2);
    for (let round = 0; round < ROUNDS_TO_WIN - 1; round++)
      state = startRound(winRound(state, 1), 0.5);
    expect(state.phase).toBe('waiting');
    state = pressButton(showSignal(state), 1, 200);

    expect(state.phase).toBe('finished');
    expect(state.matchWinner).toBe(1);
    expect(state.scores[1]).toBe(ROUNDS_TO_WIN);
  });

  it('can be won by a player who stayed ahead of the others', () => {
    let state = createMatch(2);
    state = startRound(winRound(state, 0), 0.5);
    state = startRound(winRound(state, 1), 0.5);
    state = startRound(winRound(state, 0), 0.5);
    state = pressButton(showSignal(state), 0, 100);

    expect(state.matchWinner).toBe(0);
    expect(state.scores).toEqual([3, 1]);
  });

  it('does not start another round once it is finished', () => {
    let state = createMatch(2);
    for (let round = 0; round < ROUNDS_TO_WIN; round++) state = winRoundAndContinue(state, 0);

    expect(state.phase).toBe('finished');
    expect(startRound(state, 0.5)).toBe(state);
  });
});

describe('keys', () => {
  it('gives each player a key and finds the player for a key', () => {
    expect(keyOf(0)).toBe('A');
    expect(playerForKey('l', 2)).toBe(1);
    expect(playerForKey('L', 2)).toBe(1);
    expect(playerForKey('z', 2)).toBeNull();
    expect(playerForKey('z', 3)).toBe(2);
    expect(playerForKey('q', 4)).toBeNull();
  });
});
