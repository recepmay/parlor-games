import { describe, expect, it } from 'vitest';

import {
  applyMove,
  type Board,
  chooseCpuMove,
  countDiscs,
  type Disc,
  emptyBoard,
  flipsFor,
  legalMoves,
  nextTurn,
  SIZE,
} from './reversi.logic';

const boardFromRows = (rows: string): Board =>
  rows
    .replace(/\s/g, '')
    .split('')
    .map((character): Disc => (character === 'B' ? 1 : character === 'W' ? 2 : 0));

describe('reversi rules', () => {
  it('starts with the four standard centre discs', () => {
    const board = emptyBoard();

    expect(countDiscs(board)).toEqual({ black: 2, white: 2 });
    expect(board[3 * SIZE + 3]).toBe(2);
    expect(board[3 * SIZE + 4]).toBe(1);
    expect(board[4 * SIZE + 3]).toBe(1);
    expect(board[4 * SIZE + 4]).toBe(2);
  });

  it('gives black exactly the four standard opening moves', () => {
    expect(legalMoves(emptyBoard(), 1).sort((first, second) => first - second)).toEqual([
      2 * SIZE + 3,
      3 * SIZE + 2,
      4 * SIZE + 5,
      5 * SIZE + 4,
    ]);
  });

  it('only allows moves that capture at least one opponent disc', () => {
    expect(flipsFor(emptyBoard(), 0, 1)).toEqual([]);
    expect(flipsFor(emptyBoard(), 2 * SIZE + 3, 1)).toEqual([3 * SIZE + 3]);
  });

  it('flips discs in every applicable direction at once', () => {
    const board = boardFromRows(`
      ........
      ...B....
      ...W....
      .BW.WWB.
      ...W....
      ...B....
      ........
      ........
    `);

    const move = 3 * SIZE + 3;
    const flipped = flipsFor(board, move, 1).sort((first, second) => first - second);

    expect(flipped).toEqual([2 * SIZE + 3, 3 * SIZE + 2, 3 * SIZE + 4, 3 * SIZE + 5, 4 * SIZE + 3]);
    const moved = applyMove(board, move, 1);
    expect(countDiscs(moved).white).toBe(0);
    expect(moved[move]).toBe(1);
  });

  it('does not flip a line that is not closed by the mover’s own disc', () => {
    const board = boardFromRows(`
      ........
      ........
      ........
      ..WW....
      ........
      ........
      ........
      ........
    `);

    expect(flipsFor(board, 3 * SIZE + 1, 1)).toEqual([]);
  });

  it('throws when asked to play an illegal move', () => {
    expect(() => applyMove(emptyBoard(), 0, 1)).toThrow();
  });

  it('ends the game when neither player can move', () => {
    const board = boardFromRows('B'.repeat(63) + '.');

    expect(nextTurn(board, 1)).toEqual({ passed: null, turn: null });
  });

  it('skips a player with no legal move and lets the other go again', () => {
    const board = boardFromRows(`
      WBB.....
      ........
      ........
      ........
      ........
      ........
      ........
      ........
    `);

    // White just moved. Black cannot capture anything, but white can (it flanks the two black discs).
    expect(nextTurn(board, 2)).toEqual({ passed: 1, turn: 2 });
  });

  it('counts the discs for the final score', () => {
    expect(countDiscs(boardFromRows('B'.repeat(40) + 'W'.repeat(20) + '.'.repeat(4)))).toEqual({
      black: 40,
      white: 20,
    });
  });
});

describe('reversi CPU', () => {
  it.each(['easy', 'medium', 'hard'] as const)('only ever picks a legal move on %s', (level) => {
    let board = emptyBoard();
    let player: 1 | 2 = 1;

    for (let turn = 0; turn < 12; turn++) {
      const moves = legalMoves(board, player);
      if (moves.length === 0) break;
      const move = chooseCpuMove(board, player, level);
      expect(moves).toContain(move);
      board = applyMove(board, move, player);
      player = player === 1 ? 2 : 1;
    }
  });

  it('takes a corner when one is available on hard', () => {
    const board = boardFromRows(`
      ........
      .W......
      ..B.....
      ........
      ........
      ........
      ........
      ........
    `);

    // Black can capture the white disc by playing the corner (0,0).
    expect(chooseCpuMove(board, 1, 'hard')).toBe(0);
  });
});
