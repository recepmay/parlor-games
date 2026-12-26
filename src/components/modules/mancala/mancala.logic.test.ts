import { describe, expect, it } from 'vitest';

import {
  chooseCpuPit,
  FIRST_STORE,
  type MancalaState,
  newGame,
  oppositeOf,
  playablePits,
  SECOND_STORE,
  sow,
} from './mancala.logic';

function play(state: MancalaState, place: number): MancalaState {
  const result = sow(state, place);
  if (!result.ok) throw new Error(result.reason);

  return result.state;
}

/** A game with the places set as listed, with player 1 to move unless told otherwise. */
function position(places: number[], turn: 1 | 2 = 1): MancalaState {
  return { ...newGame(), places, turn };
}

describe('a new game', () => {
  it('has four stones in each of the twelve pits and empty stores', () => {
    const state = newGame();

    expect(state.places).toHaveLength(14);
    expect(state.places.filter((stones) => stones === 4)).toHaveLength(12);
    expect(state.places[FIRST_STORE]).toBe(0);
    expect(state.places[SECOND_STORE]).toBe(0);
    expect(state.turn).toBe(1);
    expect(playablePits(state)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(playablePits(state, 2)).toEqual([7, 8, 9, 10, 11, 12]);
  });

  it('pairs every pit with the one across the board', () => {
    expect(oppositeOf(0)).toBe(12);
    expect(oppositeOf(5)).toBe(7);
    expect(oppositeOf(12)).toBe(0);
  });
});

describe('sowing', () => {
  it('drops one stone in each following place, counter-clockwise, and passes the turn', () => {
    const state = play(newGame(), 1);

    expect(state.places.slice(0, 6)).toEqual([4, 0, 5, 5, 5, 5]);
    expect(state.places[6]).toBe(0);
    expect(state.turn).toBe(2);
    expect(state.lastMove).toEqual({ captured: 0, extraTurn: false, pitNumber: 2, player: 1 });
  });

  it("adds a stone to the mover's own store as it passes", () => {
    const state = play(newGame(), 5);

    expect(state.places[FIRST_STORE]).toBe(1);
    expect(state.places.slice(7, 10)).toEqual([5, 5, 5]);
  });

  it("skips the opponent's store", () => {
    const state = play(position([0, 1, 0, 0, 0, 9, 0, 0, 0, 0, 0, 0, 0, 0]), 5);

    expect(state.places[SECOND_STORE]).toBe(0);
    expect(state.places[FIRST_STORE]).toBe(1);
    expect(state.places.slice(7, 13)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(state.places.slice(0, 2)).toEqual([1, 2]);
  });

  it('keeps the stones in play: nothing is lost or added', () => {
    let state = newGame();

    for (let moveNumber = 0; moveNumber < 8; moveNumber++) {
      state = play(state, playablePits(state)[0] as number);
      expect(state.places.reduce((total, stones) => total + stones, 0)).toBe(48);
    }

    expect(state.places.reduce((total, stones) => total + stones, 0)).toBe(48);
  });

  it('never changes the state it was given', () => {
    const state = newGame();
    const before = [...state.places];
    play(state, 0);

    expect(state.places).toEqual(before);
    expect(state.turn).toBe(1);
  });
});

describe('extra turns', () => {
  it('lets the player go again when the last stone lands in their own store', () => {
    const state = play(newGame(), 2);

    expect(state.places[FIRST_STORE]).toBe(1);
    expect(state.turn).toBe(1);
    expect(state.lastMove?.extraTurn).toBe(true);
  });

  it('works for player 2 too', () => {
    const state = play(newGame(), 0);
    const second = play(state, 9);

    expect(second.places[SECOND_STORE]).toBe(1);
    expect(second.turn).toBe(2);
  });
});

describe('captures', () => {
  it('takes the opposite stones and the last stone into the store', () => {
    const state = play(position([1, 0, 0, 0, 1, 0, 0, 3, 0, 0, 0, 5, 0, 0]), 0);

    expect(state.places[1]).toBe(0);
    expect(state.places[oppositeOf(1)]).toBe(0);
    expect(state.places[FIRST_STORE]).toBe(6);
    expect(state.lastMove?.captured).toBe(5);
    expect(state.turn).toBe(2);
  });

  it('captures nothing when the opposite pit is empty', () => {
    const state = play(position([1, 0, 0, 0, 0, 2, 0, 3, 0, 0, 0, 0, 0, 0]), 0);

    expect(state.places[1]).toBe(1);
    expect(state.places[FIRST_STORE]).toBe(0);
    expect(state.lastMove?.captured).toBe(0);
  });

  it('captures nothing when the last stone lands in a pit that already held stones', () => {
    const state = play(position([1, 2, 0, 0, 0, 2, 0, 3, 0, 0, 0, 5, 0, 0]), 0);

    expect(state.places[1]).toBe(3);
    expect(state.places[11]).toBe(5);
  });

  it("captures nothing when the last stone lands on the opponent's side", () => {
    const state = play(position([1, 0, 0, 0, 0, 2, 0, 0, 3, 0, 0, 0, 0, 0]), 5);

    expect(state.places[7]).toBe(1);
    expect(state.lastMove?.captured).toBe(0);
  });
});

describe('invalid moves', () => {
  it('refuses an empty pit', () => {
    const state = play(newGame(), 1);

    expect(sow(state, 1)).toEqual({ ok: false, reason: 'notYourPit' });
    expect(sow(position([0, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0]), 0)).toEqual({
      ok: false,
      reason: 'emptyPit',
    });
  });

  it("refuses the opponent's pits, the stores, and places that do not exist", () => {
    const state = newGame();

    expect(sow(state, 7)).toEqual({ ok: false, reason: 'notYourPit' });
    expect(sow(state, FIRST_STORE)).toEqual({ ok: false, reason: 'notYourPit' });
    expect(sow(state, 14)).toEqual({ ok: false, reason: 'notYourPit' });
    expect(sow(state, -1)).toEqual({ ok: false, reason: 'notYourPit' });
    expect(sow(state, 1.5)).toEqual({ ok: false, reason: 'notYourPit' });
  });
});

describe('the end of the game', () => {
  it("ends when a side is empty and gives the remaining stones to the side's owner", () => {
    const state = play(position([0, 0, 0, 0, 0, 1, 10, 3, 0, 0, 0, 0, 5, 8]), 5);

    expect(state.status).toBe('won');
    expect(state.places.slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(state.places.slice(7, 13)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(state.places[FIRST_STORE]).toBe(11);
    expect(state.places[SECOND_STORE]).toBe(16);
    expect(state.winner).toBe(2);
    expect(playablePits(state)).toEqual([]);
    expect(sow(state, 0)).toEqual({ ok: false, reason: 'finished' });
  });

  it('adds the leftover stones to the stores before counting', () => {
    const state = play(position([0, 0, 0, 0, 0, 1, 10, 3, 0, 0, 0, 0, 0, 14]), 5);

    expect(state.places[FIRST_STORE]).toBe(11);
    expect(state.places[SECOND_STORE]).toBe(17);
  });

  it('declares a draw when both stores hold the same', () => {
    const state = play(position([0, 0, 0, 0, 0, 1, 5, 0, 0, 0, 0, 0, 1, 5]), 5);

    expect(state.status).toBe('draw');
    expect(state.winner).toBeNull();
  });

  it('declares player 1 the winner with the larger store', () => {
    const state = play(position([0, 0, 0, 0, 0, 1, 20, 1, 0, 0, 0, 0, 0, 5]), 5);

    expect(state.winner).toBe(1);
  });
});

describe('chooseCpuPit', () => {
  it('takes the pit that gives another turn on the first move', () => {
    expect(chooseCpuPit(newGame(), 'easy', () => 0.99)).toBe(2);
  });
});
