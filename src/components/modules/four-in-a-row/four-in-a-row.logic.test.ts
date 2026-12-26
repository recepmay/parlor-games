import { describe, expect, it } from 'vitest';

import {
  bestColumns,
  type Board,
  COLS,
  drop,
  emptyBoard,
  findWin,
  isDraw,
  landingRow,
  parseColumnMove,
  type Player,
  ROWS,
  WINDOWS,
} from './four-in-a-row.logic';

function play(moves: number[], first: Player = 1): Board {
  let board = emptyBoard();
  let player = first;

  for (const col of moves) {
    board = drop(board, col, player);
    player = player === 1 ? 2 : 1;
  }

  return board;
}

describe('four in a row rules', () => {
  it('has 69 winning windows on a 7×6 board', () => {
    expect(WINDOWS).toHaveLength(69);
  });

  it('drops discs to the lowest free row (gravity)', () => {
    let board = emptyBoard();
    expect(landingRow(board, 3)).toBe(ROWS - 1);
    board = drop(board, 3, 1);
    expect(landingRow(board, 3)).toBe(ROWS - 2);
    expect(board[(ROWS - 1) * COLS + 3]).toBe(1);
  });

  it('rejects a drop into a full column', () => {
    const board = play([0, 0, 0, 0, 0, 0]);
    expect(landingRow(board, 0)).toBe(-1);
    expect(() => drop(board, 0, 1)).toThrow();
  });

  it('detects a horizontal win', () => {
    const board = play([0, 0, 1, 1, 2, 2, 3]);
    expect(findWin(board)?.player).toBe(1);
  });

  it('detects a vertical win', () => {
    const board = play([0, 1, 0, 1, 0, 1, 0]);
    expect(findWin(board)?.player).toBe(1);
  });

  it('detects a rising diagonal win', () => {
    // Player 1 builds (col0,row0) (col1,row1) (col2,row2) (col3,row3) from the bottom.
    const board = play([0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]);
    expect(findWin(board)?.player).toBe(1);
  });

  it('detects a falling diagonal win', () => {
    const board = play([6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3]);
    expect(findWin(board)?.player).toBe(1);
  });

  it('does not call three in a row a win', () => {
    expect(findWin(play([0, 0, 1, 1, 2]))).toBeNull();
  });

  it('recognises a full board without a winner as a draw', () => {
    // Column pattern that fills the board with no four-in-a-row.
    const pattern = [0, 1, 2, 3, 4, 5, 6];
    const order = [0, 1, 2, 4, 3, 5, 6];
    let board = emptyBoard();
    let player: Player = 1;

    // Fill column by column in blocks of 3 to avoid verticals: use a known drawn sequence.
    const sequence = [
      0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 4, 5, 4, 5, 4, 5, 5,
      4, 5, 4, 5, 4, 6, 6, 6, 6, 6, 6,
    ];

    for (const col of sequence) {
      board = drop(board, col, player);
      expect(findWin(board)).toBeNull();
      player = player === 1 ? 2 : 1;
    }

    expect(isDraw(board)).toBe(true);
    void pattern;
    void order;
  });

  it('takes an immediate winning move', () => {
    const board = play([0, 6, 1, 6, 2]); // player 1 can complete 0-1-2-3 on the bottom row
    expect(bestColumns(board, 1, 3)).toEqual([3]);
  });

  it('blocks an immediate threat', () => {
    // Player 1 threatens the bottom row at column 3; player 2 must block.
    const board = play([0, 6, 1, 6, 2]);
    expect(bestColumns(board, 2, 3)).toEqual([3]);
  });
});

describe('parseColumnMove', () => {
  it('accepts a column on the board', () => {
    expect(parseColumnMove({ column: 3 })).toEqual({ column: 3 });
  });

  it('rejects anything else', () => {
    expect(parseColumnMove(null)).toBeNull();
    expect(parseColumnMove({ column: COLS })).toBeNull();
    expect(parseColumnMove({ column: 1.5 })).toBeNull();
    expect(parseColumnMove({ column: '2' })).toBeNull();
  });
});
