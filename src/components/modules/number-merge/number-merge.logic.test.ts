import { describe, expect, it } from 'vitest';

import { type Board, hasMoves, highestTile, move, newBoard, slideRow } from './number-merge.logic';

describe('number merge sliding', () => {
  it('merges equal neighbours once per move', () => {
    expect(slideRow([2, 2, 2, 2])).toEqual({ gained: 8, row: [4, 4, 0, 0] });
    expect(slideRow([2, 2, 4, 0])).toEqual({ gained: 4, row: [4, 4, 0, 0] });
    expect(slideRow([0, 2, 0, 2])).toEqual({ gained: 4, row: [4, 0, 0, 0] });
    expect(slideRow([2, 4, 2, 4]).row).toEqual([2, 4, 2, 4]);
  });

  it('moves in every direction', () => {
    const board: Board = [
      [2, 0, 0, 2],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [4, 0, 0, 0],
    ];

    expect(move(board, 'left').board[0]).toEqual([4, 0, 0, 0]);
    expect(move(board, 'right').board[0]).toEqual([0, 0, 0, 4]);
    expect(move(board, 'up').board.map((row) => row[0])).toEqual([2, 4, 0, 0]);
    expect(move(board, 'down').board.map((row) => row[0])).toEqual([0, 0, 2, 4]);
  });

  it('reports a move that changes nothing', () => {
    const board: Board = [
      [2, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];

    expect(move(board, 'left').moved).toBe(false);
  });
});

describe('number merge game state', () => {
  it('starts with two tiles', () => {
    expect(
      newBoard()
        .flat()
        .filter((tile) => tile > 0)
    ).toHaveLength(2);
  });

  it('knows when no move is left', () => {
    const stuck: Board = [
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ];

    expect(hasMoves(stuck)).toBe(false);
    expect(highestTile(stuck)).toBe(4);
  });
});
