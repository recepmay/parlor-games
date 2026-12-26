import type { Difficulty } from '@/types/game';

import { shuffle } from '@/libraries/utilities/game/random';

export const SIZE = 5;
export const CELL_COUNT = SIZE * SIZE;

/** How many random presses scramble the lights. More presses usually means a harder puzzle. */
export const SETUPS: Record<Difficulty, { presses: number }> = {
  easy: { presses: 3 },
  hard: { presses: 14 },
  medium: { presses: 7 },
};

/** Twenty-five lights, row by row. True is on. */
export type Board = boolean[];

export const emptyBoard = (): Board => Array<boolean>(CELL_COUNT).fill(false);

export const isSolved = (board: Board) => board.every((light) => !light);

/** The cell and its direct neighbours, which is everything one press toggles. */
export function affectedBy(index: number): number[] {
  const row = Math.floor(index / SIZE);
  const column = index % SIZE;

  return [
    [row, column],
    [row - 1, column],
    [row + 1, column],
    [row, column - 1],
    [row, column + 1],
  ]
    .filter(([nextRow, nextColumn]) => {
      return (
        (nextRow as number) >= 0 &&
        (nextRow as number) < SIZE &&
        (nextColumn as number) >= 0 &&
        (nextColumn as number) < SIZE
      );
    })
    .map(([nextRow, nextColumn]) => (nextRow as number) * SIZE + (nextColumn as number));
}

/**
 * Scrambles a dark board with real presses, so a way back always exists.
 * The result is never already solved.
 */
export function createBoard(presses: number): Board {
  const cells = Array.from({ length: CELL_COUNT }, (_, index) => index);

  const board = shuffle(cells)
    .slice(0, presses)
    .reduce((current, index) => press(current, index), emptyBoard());

  return isSolved(board) ? createBoard(presses) : board;
}

/** One cell worth pressing next, or null when the board is already dark. */
export function findHint(board: Board): null | number {
  const solution = findSolution(board);

  return solution && solution.length > 0 ? (solution[0] as number) : null;
}

/**
 * The fewest presses that turn every light off, found with the "chase the
 * lights" method: the first row decides everything below it, so only the 32
 * first-row choices need trying. Null if the board cannot be solved.
 */
export function findSolution(board: Board): null | number[] {
  let best: null | number[] = null;

  for (let firstRow = 0; firstRow < 1 << SIZE; firstRow++) {
    let current = board;
    const presses: number[] = [];

    for (let column = 0; column < SIZE; column++) {
      if (firstRow & (1 << column)) {
        presses.push(column);
        current = press(current, column);
      }
    }

    for (let row = 1; row < SIZE; row++) {
      for (let column = 0; column < SIZE; column++) {
        if (current[(row - 1) * SIZE + column]) {
          presses.push(row * SIZE + column);
          current = press(current, row * SIZE + column);
        }
      }
    }

    if (isSolved(current) && (best === null || presses.length < best.length)) best = presses;
  }

  return best;
}

export function press(board: Board, index: number): Board {
  const next = [...board];
  for (const cell of affectedBy(index)) next[cell] = !next[cell];

  return next;
}
