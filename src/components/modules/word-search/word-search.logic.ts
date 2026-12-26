import type { Difficulty } from '@/types/game';

import {
  chance,
  randomBetween,
  randomInt,
  sample,
  shuffle,
} from '@/libraries/utilities/game/random';

export const GRID_SIZE = 10;
export const WORD_COUNT = 7;

/** With seven words someone always reaches four first, so there are no draws. */
export const WINNING_COUNT = Math.floor(WORD_COUNT / 2) + 1;

export interface Cell {
  col: number;
  row: number;
}

export interface Placement {
  col: number;
  dCol: number;
  dRow: number;
  row: number;
  word: string;
}

export interface Puzzle {
  grid: string[][];
  placements: Placement[];
}

const DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

export const cellsOf = (placement: Placement): Cell[] =>
  Array.from({ length: placement.word.length }, (_, index) => ({
    col: placement.col + placement.dCol * index,
    row: placement.row + placement.dRow * index,
  }));

/** Hides WORD_COUNT words from `pool` in a 10×10 grid, in any of the 8 directions (including backwards). */
export function buildPuzzle(pool: readonly string[]): Puzzle {
  const clean = [
    ...new Set(
      pool
        .map((word) => word.toLowerCase())
        .filter((word) => /^[a-z]+$/.test(word) && word.length <= GRID_SIZE)
    ),
  ];

  for (let attempt = 0; attempt < 40; attempt++) {
    const puzzle = tryBuild(sample(clean, WORD_COUNT));
    if (puzzle) return puzzle;
  }

  throw new Error('Could not place the words in the grid');
}

/** The straight line of cells from `from` to `to` (inclusive), or null if they are not on a row, column or diagonal. */
export function lineBetween(from: Cell, to: Cell): Cell[] | null {
  const dRow = to.row - from.row;
  const dCol = to.col - from.col;
  const length = Math.max(Math.abs(dRow), Math.abs(dCol));
  if (length === 0) return [from];
  if (dRow !== 0 && dCol !== 0 && Math.abs(dRow) !== Math.abs(dCol)) return null;
  const stepRow = Math.sign(dRow);
  const stepCol = Math.sign(dCol);

  return Array.from({ length: length + 1 }, (_, index) => ({
    col: from.col + stepCol * index,
    row: from.row + stepRow * index,
  }));
}

/** The hidden word a selection spells, forwards or backwards, if it is still to be found. */
export function matchSelection(
  grid: readonly (readonly string[])[],
  cells: readonly Cell[],
  remaining: readonly string[]
): null | string {
  if (cells.length < 2) return null;
  const text = cells.map((cell) => (grid[cell.row] as readonly string[])[cell.col]).join('');
  const reversed = [...text].reverse().join('');

  return remaining.find((word) => word === text || word === reversed) ?? null;
}

function tryBuild(words: readonly string[]): null | Puzzle {
  const grid: (null | string)[][] = Array.from({ length: GRID_SIZE }, () =>
    Array<null | string>(GRID_SIZE).fill(null)
  );

  const placements: Placement[] = [];

  for (const word of [...words].sort(
    (firstWord, secondWord) => secondWord.length - firstWord.length
  )) {
    let placed = false;

    for (let attempt = 0; attempt < 250 && !placed; attempt++) {
      const [dRow, dCol] = DIRECTIONS[randomInt(0, DIRECTIONS.length)] as readonly [number, number];
      const row = randomInt(0, GRID_SIZE);
      const col = randomInt(0, GRID_SIZE);
      const endRow = row + dRow * (word.length - 1);
      const endCol = col + dCol * (word.length - 1);
      if (endRow < 0 || endRow >= GRID_SIZE || endCol < 0 || endCol >= GRID_SIZE) continue;

      const fits = [...word].every((letter, index) => {
        const existing = (grid[row + dRow * index] as (null | string)[])[col + dCol * index];

        return existing === null || existing === letter;
      });

      if (!fits) continue;
      [...word].forEach((letter, index) => {
        (grid[row + dRow * index] as (null | string)[])[col + dCol * index] = letter;
      });
      placements.push({ col, dCol, dRow, row, word });
      placed = true;
    }

    if (!placed) return null;
  }

  const filled = grid.map((line) =>
    line.map((character) => character ?? (ALPHABET[randomInt(0, ALPHABET.length)] as string))
  );

  return { grid: filled, placements };
}

/** Seconds between the CPU's finds. */
const CPU_FIND_SECONDS: Record<Difficulty, readonly [number, number]> = {
  easy: [18, 30],
  hard: [7, 13],
  medium: [11, 20],
};

export const nextCpuDelayMs = (difficulty: Difficulty): number => {
  const [min, max] = CPU_FIND_SECONDS[difficulty];

  return randomBetween(min, max) * 1000;
};

/** The CPU finds words in no particular order; occasionally it goes for the longest first. */
export function cpuPick(remaining: readonly string[]): null | string {
  if (remaining.length === 0) return null;

  const order = chance(0.3)
    ? [...remaining].sort((firstWord, secondWord) => secondWord.length - firstWord.length)
    : shuffle(remaining);

  return order[0] as string;
}
