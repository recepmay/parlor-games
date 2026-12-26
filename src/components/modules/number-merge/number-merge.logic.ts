import type { Difficulty } from '@/types/game';

import { randomInt } from '@/libraries/utilities/game/random';

export const BOARD_SIZE = 4;

export type Board = number[][];
export type Direction = 'down' | 'left' | 'right' | 'up';

/** The tile the CPU says it can reach. Make it first to win. */
export const TARGET_TILE: Record<Difficulty, number> = { easy: 256, hard: 1024, medium: 512 };

export interface MoveResult {
  board: Board;
  gained: number;
  moved: boolean;
}

export function addRandomTile(board: Board): Board {
  const empty: [number, number][] = [];
  board.forEach((row, rowIndex) =>
    row.forEach((tile, columnIndex) => {
      if (tile === 0) empty.push([rowIndex, columnIndex]);
    })
  );
  if (empty.length === 0) return board;
  const [rowIndex, columnIndex] = empty[randomInt(0, empty.length - 1)] as [number, number];

  return board.map((row, index) =>
    index === rowIndex
      ? row.map((tile, column) => (column === columnIndex ? (Math.random() < 0.9 ? 2 : 4) : tile))
      : row
  );
}

export function hasMoves(board: Board): boolean {
  return (['up', 'down', 'left', 'right'] as const).some(
    (direction) => move(board, direction).moved
  );
}

export function highestTile(board: Board): number {
  return Math.max(...board.flat());
}

/** Moves every tile in a direction. Rotates so every direction becomes "left". */
export function move(board: Board, direction: Direction): MoveResult {
  const turns = { down: 1, left: 0, right: 2, up: 3 }[direction];
  let working = board;
  for (let count = 0; count < turns; count += 1) working = rotateClockwise(working);
  let gained = 0;
  working = working.map((row) => {
    const slid = slideRow(row);
    gained += slid.gained;

    return slid.row;
  });
  for (let count = 0; count < (4 - turns) % 4; count += 1) working = rotateClockwise(working);

  const moved = working.some((row, rowIndex) =>
    row.some((tile, columnIndex) => tile !== (board[rowIndex] as number[])[columnIndex])
  );

  return { board: working, gained, moved };
}

export function newBoard(): Board {
  return addRandomTile(addRandomTile(emptyBoard()));
}

/** Slides one row to the left, merging equal neighbours once each. */
export function slideRow(row: readonly number[]): { gained: number; row: number[] } {
  const tiles = row.filter((tile) => tile !== 0);
  const merged: number[] = [];
  let gained = 0;

  for (let index = 0; index < tiles.length; index += 1) {
    const tile = tiles[index] as number;

    if (tile === tiles[index + 1]) {
      merged.push(tile * 2);
      gained += tile * 2;
      index += 1;
    } else {
      merged.push(tile);
    }
  }

  while (merged.length < row.length) merged.push(0);

  return { gained, row: merged };
}

function emptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () => Array<number>(BOARD_SIZE).fill(0));
}

function rotateClockwise(board: Board): Board {
  return board.map((_, rowIndex) =>
    board.map(
      (_cell, columnIndex) => (board[BOARD_SIZE - 1 - columnIndex] as number[])[rowIndex] as number
    )
  );
}
