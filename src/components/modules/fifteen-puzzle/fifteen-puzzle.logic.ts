import { randomInt } from '@/libraries/utilities/random';

export const SIZE = 4;
export const TILE_COUNT = SIZE * SIZE;
const SHUFFLE_MOVES = 300;

/** Sixteen cells, row by row. The numbers are the tiles and 0 is the empty space. */
export type Board = number[];

export type Direction = 'down' | 'left' | 'right' | 'up';

const STEPS: Record<Direction, [number, number]> = {
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
  up: [-1, 0],
};

export function isSolved(board: Board): boolean {
  return board.every((tile, index) => tile === (index + 1) % TILE_COUNT);
}

export function solvedBoard(): Board {
  return Array.from({ length: TILE_COUNT }, (_, index) => (index + 1) % TILE_COUNT);
}

const rowOf = (index: number) => Math.floor(index / SIZE);
const columnOf = (index: number) => index % SIZE;

/**
 * Scrambles a solved board with legal moves only, so every result can be solved.
 * It never undoes its own last move and never returns a solved board.
 */
export function createBoard(moves = SHUFFLE_MOVES): Board {
  let board = solvedBoard();
  let previousEmpty = -1;
  for (let move = 0; move < moves; move++) {
    const empty = board.indexOf(0);
    const options = neighboursOf(empty).filter((index) => index !== previousEmpty);
    const choice = options[randomInt(0, options.length)] as number;
    previousEmpty = empty;
    board = moveTile(board, choice) as Board;
  }
  return isSolved(board) ? createBoard(moves) : board;
}

/** The standard parity test: a board is solvable exactly when this is true. */
export function isSolvable(board: Board): boolean {
  const tiles = board.filter((tile) => tile !== 0);
  let inversions = 0;
  for (let first = 0; first < tiles.length; first++)
    for (let second = first + 1; second < tiles.length; second++)
      if ((tiles[first] as number) > (tiles[second] as number)) inversions++;
  const emptyRowFromBottom = SIZE - rowOf(board.indexOf(0));
  return emptyRowFromBottom % 2 === 0 ? inversions % 2 === 1 : inversions % 2 === 0;
}

/** Slides the tile at `index` into the empty space. Returns null when it is not next to it. */
export function moveTile(board: Board, index: number): Board | null {
  const empty = board.indexOf(0);
  if (index === empty || !neighboursOf(empty).includes(index)) return null;
  const next = [...board];
  next[empty] = board[index] as number;
  next[index] = 0;
  return next;
}

/** Cells that touch the given cell along a row or column. */
export function neighboursOf(index: number): number[] {
  return Object.values(STEPS)
    .map(([rowStep, columnStep]) => [rowOf(index) + rowStep, columnOf(index) + columnStep] as const)
    .filter(([row, column]) => row >= 0 && row < SIZE && column >= 0 && column < SIZE)
    .map(([row, column]) => row * SIZE + column);
}

/**
 * Slides the tile that travels in `direction` into the empty space, so pressing
 * "left" moves the tile on the right of the gap leftwards. Null when no tile can.
 */
export function slide(board: Board, direction: Direction): Board | null {
  const empty = board.indexOf(0);
  const [rowStep, columnStep] = STEPS[direction];
  const row = rowOf(empty) - rowStep;
  const column = columnOf(empty) - columnStep;
  if (row < 0 || row >= SIZE || column < 0 || column >= SIZE) return null;
  return moveTile(board, row * SIZE + column);
}
