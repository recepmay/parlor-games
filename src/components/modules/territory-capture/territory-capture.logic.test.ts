import { describe, expect, it } from 'vitest';

import {
  type Cell,
  chooseCpuCell,
  claimableCells,
  claimCell,
  countCells,
  createTerritory,
  fillEnclosures,
  hasPassed,
  neighboursOf,
  startingCell,
  type TerritoryState,
  turnsLeft,
} from './territory-capture.logic';

function claim(state: TerritoryState, cell: number): TerritoryState {
  const result = claimCell(state, cell);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

function start(size = 6, turns = 8): TerritoryState {
  const result = createTerritory(size, turns);
  if (!result.ok) throw new Error(result.reason);
  return result.state;
}

describe('setting up', () => {
  it('starts each player in an opposite corner with player 1 to move', () => {
    const state = start(8);

    expect(state.board[startingCell(1, 8)]).toBe(1);
    expect(state.board[startingCell(2, 8)]).toBe(2);
    expect(state.board[0]).toBe(1);
    expect(state.board[63]).toBe(2);
    expect(countCells(state, 1)).toBe(1);
    expect(countCells(state, 2)).toBe(1);
    expect(state.turn).toBe(1);
    expect(turnsLeft(state, 1)).toBe(8);
  });

  it('accepts the three board sizes and refuses anything else', () => {
    for (const size of [6, 8, 10]) expect(createTerritory(size, 8).ok).toBe(true);
    expect(createTerritory(7, 8)).toEqual({ ok: false, reason: 'size' });
    expect(createTerritory(6, 0)).toEqual({ ok: false, reason: 'turns' });
    expect(createTerritory(6, 37)).toEqual({ ok: false, reason: 'turns' });
    expect(createTerritory(6, 2.5)).toEqual({ ok: false, reason: 'turns' });
  });
});

describe('claiming cells', () => {
  it("may only claim an empty cell next to the player's own territory", () => {
    const state = start();

    expect(claimableCells(state, 1)).toEqual([1, 6]);
    expect(claimableCells(state, 2)).toEqual([29, 34]);
  });

  it('claims the cell, counts the turn and passes to the other player', () => {
    const state = claim(start(), 1);

    expect(state.board[1]).toBe(1);
    expect(state.turn).toBe(2);
    expect(state.lastClaim).toBe(1);
    expect(state.turnsTaken).toEqual({ 1: 1, 2: 0 });
    expect(turnsLeft(state, 1)).toBe(7);
  });

  it("refuses a cell that is not next to the player's territory, is taken, or is off the board", () => {
    const state = start();

    expect(claimCell(state, 14)).toEqual({ ok: false, reason: 'notAdjacent' });
    expect(claimCell(state, 7)).toEqual({ ok: false, reason: 'notAdjacent' });
    expect(claimCell(state, 0)).toEqual({ ok: false, reason: 'occupied' });
    expect(claimCell(state, 35)).toEqual({ ok: false, reason: 'occupied' });
    expect(claimCell(state, -1)).toEqual({ ok: false, reason: 'outside' });
    expect(claimCell(state, 36)).toEqual({ ok: false, reason: 'outside' });
  });

  it('never changes the state it was given', () => {
    const state = start();
    const before = [...state.board];
    claim(state, 1);

    expect(state.board).toEqual(before);
    expect(state.turn).toBe(1);
  });

  it("does not let a player claim next to the opponent's territory only", () => {
    const state = claim(start(), 1);

    expect(claimCell(state, 2)).toEqual({ ok: false, reason: 'notAdjacent' });
  });

  it('has four neighbours in the middle, three on an edge and two in a corner', () => {
    expect(neighboursOf(6, 14)).toHaveLength(4);
    expect(neighboursOf(6, 3)).toHaveLength(3);
    expect(neighboursOf(6, 0)).toHaveLength(2);
    expect(neighboursOf(6, 5)).toHaveLength(2);
  });
});

describe('enclosed territory', () => {
  it('gives an empty pocket to the only player who surrounds it', () => {
    // Player 1 holds the top row and the left column of a 3-wide pocket; the pocket touches no other player.
    const board: Cell[] = Array<Cell>(36).fill(0);
    for (const cell of [0, 1, 2, 6, 8, 12, 13, 14]) board[cell] = 1;
    board[35] = 2;

    const filled = fillEnclosures(board, 6);

    expect(filled[7]).toBe(1);
    expect(filled[20]).toBe(0);
  });

  it('leaves a region that touches both players empty', () => {
    const board: Cell[] = Array<Cell>(36).fill(0);
    board[0] = 1;
    board[35] = 2;

    expect(fillEnclosures(board, 6).filter((owner) => owner === 0)).toHaveLength(34);
  });

  it('is applied when a claim closes a pocket', () => {
    const board: Cell[] = Array<Cell>(36).fill(0);
    for (const cell of [0, 1, 2, 6, 8, 12, 13]) board[cell] = 1;
    board[35] = 2;
    const state: TerritoryState = { ...start(), board };

    const after = claim(state, 14);

    expect(after.board[7]).toBe(1);
    expect(countCells(after, 1)).toBe(9);
  });
});

describe('passing and the end of the game', () => {
  it('ends after the fixed number of turns and is a draw when the territories are level', () => {
    let state = start(6, 2);
    for (const cell of [1, 29, 2, 28]) state = claim(state, cell);

    expect(state.status).toBe('draw');
    expect(state.endReason).toBe('turnLimit');
    expect(state.winner).toBeNull();
    expect(countCells(state, 1)).toBe(3);
    expect(countCells(state, 2)).toBe(3);
    expect(claimCell(state, 3)).toEqual({ ok: false, reason: 'finished' });
  });

  it('is won by whoever holds more cells when the turns run out', () => {
    const base = start(6, 1);
    const board: Cell[] = [...base.board];
    board[1] = 1;
    board[6] = 1;

    const after = claim({ ...base, board }, 2);

    expect(after.turn).toBe(2);
    const done = claim(after, 29);
    expect(done.status).toBe('won');
    expect(done.winner).toBe(1);
  });

  it('lets a player pass when they cannot claim anything and the other player carries on', () => {
    const board: Cell[] = Array<Cell>(36).fill(2);
    board[0] = 1;
    board[1] = 2;
    board[6] = 0;
    const state: TerritoryState = { ...start(), board };

    const after = claim(state, 6);

    expect(after.status).toBe('won');
    expect(after.endReason).toBe('noMoves');
    expect(after.winner).toBe(2);
  });

  it('keeps the same player to move when the opponent has no turns left', () => {
    const base = start(6, 8);
    const state: TerritoryState = { ...base, turnsTaken: { 1: 0, 2: 8 } };

    const after = claim(state, 1);

    expect(after.status).toBe('playing');
    expect(after.turn).toBe(1);
    expect(hasPassed(state, after)).toBe(true);
  });
});

describe('chooseCpuCell', () => {
  it('claims a cell next to its own territory', () => {
    const created = createTerritory(6, 8);
    if (!created.ok) throw new Error(created.reason);

    expect(claimableCells(created.state, 1)).toContain(chooseCpuCell(created.state, 'medium'));
  });
});
