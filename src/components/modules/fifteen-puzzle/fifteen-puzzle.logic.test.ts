import { describe, expect, it } from 'vitest';

import {
  createBoard,
  isSolvable,
  isSolved,
  moveTile,
  neighboursOf,
  slide,
  solvedBoard,
} from './fifteen-puzzle.logic';

describe('15 puzzle boards', () => {
  it('starts from the solved layout with the space last', () => {
    const board = solvedBoard();

    expect(board.slice(0, 15)).toEqual(Array.from({ length: 15 }, (_, index) => index + 1));
    expect(board[15]).toBe(0);
    expect(isSolved(board)).toBe(true);
  });

  it('only creates scrambled boards that are solvable and not already solved', () => {
    for (let run = 0; run < 50; run++) {
      const board = createBoard();

      expect([...board].sort((first, second) => first - second)).toEqual(
        Array.from({ length: 16 }, (_, index) => index)
      );
      expect(isSolvable(board)).toBe(true);
      expect(isSolved(board)).toBe(false);
    }
  });

  it('recognises an unsolvable board', () => {
    const board = solvedBoard();
    [board[0], board[1]] = [board[1] as number, board[0] as number];

    expect(isSolvable(board)).toBe(false);
  });
});

describe('15 puzzle moves', () => {
  it('slides a tile next to the space and keeps the board valid', () => {
    const next = moveTile(solvedBoard(), 14);

    expect(next?.[15]).toBe(15);
    expect(next?.[14]).toBe(0);
    expect(next && isSolvable(next)).toBe(true);
  });

  it('refuses tiles that are not next to the space, diagonal ones included', () => {
    expect(moveTile(solvedBoard(), 0)).toBeNull();
    expect(moveTile(solvedBoard(), 10)).toBeNull();
    expect(moveTile(solvedBoard(), 15)).toBeNull();
  });

  it('knows the neighbours of corners and the middle', () => {
    expect(neighboursOf(0).sort((first, second) => first - second)).toEqual([1, 4]);
    expect(neighboursOf(5)).toHaveLength(4);
  });

  it('moves the tile that travels in the pressed direction', () => {
    const board = solvedBoard();

    expect(slide(board, 'right')?.[15]).toBe(15);
    expect(slide(board, 'down')?.[15]).toBe(12);
    expect(slide(board, 'left')).toBeNull();
    expect(slide(board, 'up')).toBeNull();
  });

  it('can be solved again by undoing a move', () => {
    const moved = moveTile(solvedBoard(), 14) as number[];

    expect(isSolved(moveTile(moved, 15) as number[])).toBe(true);
  });
});
