import { describe, expect, it } from 'vitest';

import {
  affectedBy,
  CELL_COUNT,
  createBoard,
  emptyBoard,
  findHint,
  findSolution,
  isSolved,
  press,
  SETUPS,
} from './all-lights-off.logic';

describe('lights out presses', () => {
  it('toggles a middle light and its four neighbours', () => {
    const board = press(emptyBoard(), 12);

    expect(board.flatMap((light, index) => (light ? [index] : []))).toEqual([7, 11, 12, 13, 17]);
  });

  it('only toggles what exists at a corner and an edge', () => {
    expect(affectedBy(0).sort((first, second) => first - second)).toEqual([0, 1, 5]);
    expect(affectedBy(2).sort((first, second) => first - second)).toEqual([1, 2, 3, 7]);
  });

  it('undoes itself when pressed twice', () => {
    const board = createBoard(5);

    expect(press(press(board, 8), 8)).toEqual(board);
  });
});

describe('lights out puzzles', () => {
  it.each(['easy', 'medium', 'hard'] as const)(
    'makes %s puzzles that are lit and can always be solved',
    (difficulty) => {
      for (let run = 0; run < 25; run++) {
        const board = createBoard(SETUPS[difficulty].presses);
        const solution = findSolution(board);

        expect(isSolved(board)).toBe(false);
        expect(solution).not.toBeNull();
        expect(solution?.length).toBeLessThanOrEqual(SETUPS[difficulty].presses);
        expect(isSolved((solution ?? []).reduce(press, board))).toBe(true);
      }
    }
  );

  it('orders difficulty by how much scrambling is done', () => {
    expect(SETUPS.easy.presses).toBeLessThan(SETUPS.medium.presses);
    expect(SETUPS.medium.presses).toBeLessThan(SETUPS.hard.presses);
  });

  it('suggests a press that is part of a real solution', () => {
    const board = createBoard(6);
    const hint = findHint(board) as number;

    expect(findSolution(board)).toContain(hint);
    expect(findSolution(press(board, hint))?.length).toBe((findSolution(board)?.length ?? 0) - 1);
  });

  it('has nothing to suggest on a dark board', () => {
    expect(findHint(emptyBoard())).toBeNull();
    expect(findSolution(emptyBoard())).toEqual([]);
  });

  it('cannot solve every possible board, so a hand-made unsolvable one returns null', () => {
    // Lighting only the corner at index 0 cannot be fixed on a 5 by 5 board.
    const board = emptyBoard();
    board[0] = true;

    expect(findSolution(board)).toBeNull();
    expect(CELL_COUNT).toBe(25);
  });
});
