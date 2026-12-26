import { describe, expect, it } from 'vitest';

import {
  type Attempt,
  createGame,
  currentRound,
  isSoloWin,
  LOCAL_ROUNDS_PER_PLAYER,
  MAXIMUM_WAIT_MILLISECONDS,
  MINIMUM_WAIT_MILLISECONDS,
  PENALTY_MILLISECONDS,
  press,
  type ReactionState,
  showSignal,
  SOLO_ROUNDS,
  startRound,
  summarise,
  waitFromRandom,
  winnerOf,
} from './reaction-test.logic';

/** Plays one round: waits, shows the signal, and presses after `reaction` milliseconds (or too early). */
function playRound(state: ReactionState, reaction: 'early' | number): ReactionState {
  const waiting = startRound(state, 0.5);
  if (reaction === 'early') return press(waiting, 0);

  return press(showSignal(waiting), reaction);
}

const valid = (milliseconds: number): Attempt => ({ kind: 'valid', milliseconds });

describe('waitFromRandom', () => {
  it('maps a random number into the allowed waiting range', () => {
    expect(waitFromRandom(0)).toBe(MINIMUM_WAIT_MILLISECONDS);
    expect(waitFromRandom(0.5)).toBe(
      MINIMUM_WAIT_MILLISECONDS + (MAXIMUM_WAIT_MILLISECONDS - MINIMUM_WAIT_MILLISECONDS) / 2
    );
    expect(waitFromRandom(1)).toBeLessThan(MAXIMUM_WAIT_MILLISECONDS);
    expect(waitFromRandom(-3)).toBe(MINIMUM_WAIT_MILLISECONDS);
  });
});

describe('a round', () => {
  it('goes from idle through waiting and the signal to the shown result', () => {
    let state = createGame('solo');
    expect(state.phase).toBe('idle');

    state = startRound(state, 0.2);
    expect(state.phase).toBe('waiting');
    expect(state.waitMilliseconds).toBe(waitFromRandom(0.2));

    state = showSignal(state);
    expect(state.phase).toBe('signal');

    state = press(state, 287.4);
    expect(state.phase).toBe('shown');
    expect(state.lastAttempt).toEqual({ attempt: valid(287), player: 1 });
  });

  it('counts a press before the signal as a false start', () => {
    const state = playRound(createGame('solo'), 'early');

    expect(state.attempts[1]).toEqual([{ kind: 'early' }]);
    expect(state.lastAttempt?.attempt).toEqual({ kind: 'early' });
  });

  it('ignores presses when no round is under way', () => {
    const idle = createGame('solo');

    expect(press(idle, 100)).toBe(idle);
    expect(showSignal(idle)).toBe(idle);
  });

  it('cannot restart a round that is waiting or showing the signal', () => {
    const waiting = startRound(createGame('solo'), 0.5);

    expect(startRound(waiting, 0.1)).toBe(waiting);
    expect(startRound(showSignal(waiting), 0.1).phase).toBe('signal');
  });

  it('never records a negative time', () => {
    const state = press(showSignal(startRound(createGame('solo'), 0.5)), -20);

    expect(state.attempts[1]).toEqual([valid(0)]);
  });
});

describe('summarise', () => {
  it('finds the best time and the average', () => {
    expect(summarise([valid(300), valid(200), valid(400)])).toEqual({
      averageMilliseconds: 300,
      bestMilliseconds: 200,
      falseStarts: 0,
    });
  });

  it('penalises false starts in the average but not in the best time', () => {
    const summary = summarise([valid(300), { kind: 'early' }]);

    expect(summary.averageMilliseconds).toBe((300 + PENALTY_MILLISECONDS) / 2);
    expect(summary.bestMilliseconds).toBe(300);
    expect(summary.falseStarts).toBe(1);
  });

  it('has nothing to report before any attempt', () => {
    expect(summarise([])).toEqual({
      averageMilliseconds: null,
      bestMilliseconds: null,
      falseStarts: 0,
    });
  });

  it('has no best time when every attempt was a false start', () => {
    expect(summarise([{ kind: 'early' }]).bestMilliseconds).toBeNull();
  });
});

describe('solo game', () => {
  it('finishes after the fixed number of rounds', () => {
    let state = createGame('solo');

    for (let round = 1; round <= SOLO_ROUNDS; round++) {
      expect(state.phase).not.toBe('finished');
      state = playRound(state, 300);
    }

    expect(state.phase).toBe('finished');
    expect(state.attempts[1]).toHaveLength(SOLO_ROUNDS);
  });

  it('counts the round for the player', () => {
    let state = createGame('solo');
    expect(currentRound(state)).toBe(1);
    state = playRound(state, 300);

    expect(currentRound(state)).toBe(2);
  });

  it('is won with an average at or below the difficulty limit', () => {
    let state = createGame('solo');
    for (let round = 0; round < SOLO_ROUNDS; round++) state = playRound(state, 450);

    expect(isSoloWin(state, 'easy')).toBe(true);
    expect(isSoloWin(state, 'medium')).toBe(true);
    expect(isSoloWin(state, 'hard')).toBe(false);
  });

  it('is lost when false starts drag the average up', () => {
    let state = createGame('solo');
    for (let round = 0; round < SOLO_ROUNDS; round++)
      state = playRound(state, round < 3 ? 'early' : 200);

    expect(isSoloWin(state, 'easy')).toBe(false);
  });
});

describe('two-player game', () => {
  it('alternates the players every round', () => {
    let state = createGame('local');
    expect(state.player).toBe(1);

    state = playRound(state, 300);
    expect(state.player).toBe(2);
    expect(state.lastAttempt?.player).toBe(1);

    state = playRound(state, 350);
    expect(state.player).toBe(1);
    expect(state.attempts[1]).toHaveLength(1);
    expect(state.attempts[2]).toHaveLength(1);
  });

  it('finishes when both players have played all their rounds', () => {
    let state = createGame('local');

    for (let round = 0; round < LOCAL_ROUNDS_PER_PLAYER * 2; round++) {
      expect(state.phase).not.toBe('finished');
      state = playRound(state, 300 + round);
    }

    expect(state.phase).toBe('finished');
  });

  it('names the faster player as the winner, and calls equal averages a draw', () => {
    let state = createGame('local');
    for (let round = 0; round < LOCAL_ROUNDS_PER_PLAYER * 2; round++)
      state = playRound(state, round % 2 === 0 ? 250 : 400);
    expect(winnerOf(state)).toBe(1);

    state = createGame('local');
    for (let round = 0; round < LOCAL_ROUNDS_PER_PLAYER * 2; round++) state = playRound(state, 300);
    expect(winnerOf(state)).toBeNull();
  });

  it('lets a false start cost a player the win', () => {
    let state = createGame('local');

    for (let round = 0; round < LOCAL_ROUNDS_PER_PLAYER * 2; round++) {
      state = playRound(state, round === 0 ? 'early' : 300);
    }

    expect(winnerOf(state)).toBe(2);
  });
});
