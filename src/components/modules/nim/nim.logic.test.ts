import { describe, expect, it } from 'vitest';

import {
  chooseCpuTake,
  createNim,
  MAX_PILE_SIZE,
  MAX_PILES,
  type NimState,
  objectsTakenBy,
  remainingObjects,
  takenFrom,
  takeObjects,
} from './nim.logic';

function start(piles: number[], misere = false): NimState {
  const result = createNim(piles, misere);
  if (!result.ok) throw new Error(result.reason);

  return result.state;
}

function take(state: NimState, pileIndex: number, count: number): NimState {
  const result = takeObjects(state, pileIndex, count);
  if (!result.ok) throw new Error(result.reason);

  return result.state;
}

describe('takenFrom', () => {
  it('counts what both players took from one pile', () => {
    const state = take(take(take(start([5, 4]), 0, 2), 1, 1), 0, 1);

    expect(takenFrom(state, 0)).toBe(3);
    expect(takenFrom(state, 1)).toBe(1);
  });
});

describe('setting up', () => {
  it('starts with the piles as given and player 1 to move', () => {
    const state = start([3, 4, 5]);

    expect(state.piles).toEqual([3, 4, 5]);
    expect(state.turn).toBe(1);
    expect(state.misere).toBe(false);
    expect(remainingObjects(state)).toBe(12);
  });

  it('refuses too few or too many piles and sizes outside the allowed range', () => {
    expect(createNim([4], false)).toEqual({ ok: false, reason: 'pileCount' });
    expect(createNim(Array(MAX_PILES + 1).fill(2), false)).toEqual({
      ok: false,
      reason: 'pileCount',
    });
    expect(createNim([3, 0], false)).toEqual({ ok: false, reason: 'pileSize' });
    expect(createNim([3, MAX_PILE_SIZE + 1], false)).toEqual({ ok: false, reason: 'pileSize' });
    expect(createNim([3, 1.5], false)).toEqual({ ok: false, reason: 'pileSize' });
  });

  it('does not share the array it was given', () => {
    const piles = [3, 4];
    const state = start(piles);
    piles[0] = 9;

    expect(state.piles).toEqual([3, 4]);
  });
});

describe('taking objects', () => {
  it('removes any number from one pile and passes the turn', () => {
    const state = take(start([3, 4, 5]), 1, 3);

    expect(state.piles).toEqual([3, 1, 5]);
    expect(state.turn).toBe(2);
    expect(state.history).toEqual([{ count: 3, pileIndex: 1, player: 1 }]);
  });

  it('can empty a whole pile', () => {
    expect(take(start([3, 4]), 0, 3).piles).toEqual([0, 4]);
  });

  it('refuses taking nothing, taking more than the pile holds, or a pile that does not exist', () => {
    const state = start([3, 4]);

    expect(takeObjects(state, 0, 0)).toEqual({ ok: false, reason: 'tooFew' });
    expect(takeObjects(state, 0, -2)).toEqual({ ok: false, reason: 'tooFew' });
    expect(takeObjects(state, 0, 1.5)).toEqual({ ok: false, reason: 'tooFew' });
    expect(takeObjects(state, 0, 4)).toEqual({ ok: false, reason: 'tooMany' });
    expect(takeObjects(state, 2, 1)).toEqual({ ok: false, reason: 'noSuchPile' });
    expect(takeObjects(state, -1, 1)).toEqual({ ok: false, reason: 'noSuchPile' });
  });

  it('refuses a pile that is already empty', () => {
    const state = take(start([1, 4]), 0, 1);

    expect(takeObjects(state, 0, 1)).toEqual({ ok: false, reason: 'tooMany' });
  });

  it('never changes the state it was given', () => {
    const state = start([3, 4]);
    take(state, 0, 2);

    expect(state.piles).toEqual([3, 4]);
    expect(state.turn).toBe(1);
    expect(state.history).toEqual([]);
  });

  it('counts the objects each player has taken', () => {
    const state = take(take(start([5, 5]), 0, 2), 1, 4);

    expect(objectsTakenBy(state, 1)).toBe(2);
    expect(objectsTakenBy(state, 2)).toBe(4);
  });
});

describe('winning', () => {
  it('in normal play, the player who takes the last object wins', () => {
    const state = take(take(start([1, 1]), 0, 1), 1, 1);

    expect(state.status).toBe('won');
    expect(state.winner).toBe(2);
    expect(remainingObjects(state)).toBe(0);
  });

  it('in misère play, the player who takes the last object loses', () => {
    const state = take(take(start([1, 1], true), 0, 1), 1, 1);

    expect(state.status).toBe('won');
    expect(state.winner).toBe(1);
  });

  it('accepts no more moves once there is a winner', () => {
    const state = take(take(start([1, 1]), 0, 1), 1, 1);

    expect(takeObjects(state, 0, 1)).toEqual({ ok: false, reason: 'finished' });
  });

  it('does not end the game while any object is left', () => {
    const state = take(start([1, 2]), 1, 2);

    expect(state.status).toBe('playing');
    expect(state.winner).toBeNull();
  });
});

describe('chooseCpuTake', () => {
  const WITHOUT_A_SLIP = () => 0.99;

  const start = (piles: readonly number[], misere: boolean) => {
    const created = createNim(piles, misere);
    if (!created.ok) throw new Error('invalid piles');

    return created.state;
  };

  it('leaves piles that cancel out', () => {
    expect(chooseCpuTake(start([3, 4, 5], false), 'hard', WITHOUT_A_SLIP)).toEqual({
      count: 2,
      pileIndex: 0,
    });
  });

  it('leaves one object behind in misère play', () => {
    expect(chooseCpuTake(start([4, 1], true), 'hard', WITHOUT_A_SLIP)).toEqual({
      count: 4,
      pileIndex: 0,
    });
  });
});
