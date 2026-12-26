import type { Difficulty } from '@/types/game';

import { shuffle } from '@/libraries/utilities/game/random';

export const SIZE = 9;
const BOX = 3;
export const CELL_COUNT = SIZE * SIZE;
export const MAX_MISTAKES = 3;

/** Clues left on the board. Fewer clues means more deduction. */
export const SETUPS: Record<Difficulty, { clues: number }> = {
  easy: { clues: 40 },
  hard: { clues: 28 },
  medium: { clues: 33 },
};

/** A board as 81 numbers, row by row. 0 is an empty cell. */
export type Grid = number[];

export interface Hint {
  index: number;
  value: number;
}

export interface Puzzle {
  puzzle: Grid;
  solution: Grid;
}

export const rowOf = (index: number) => Math.floor(index / SIZE);
export const columnOf = (index: number) => index % SIZE;

export const boxOf = (index: number) =>
  Math.floor(rowOf(index) / BOX) * BOX + Math.floor(columnOf(index) / BOX);

interface SearchState {
  boxes: number[];
  columns: number[];
  count: number;
  first: Grid | null;
  limit: number;
  randomise: boolean;
  rows: number[];
}

/** Digits not yet used by a cell's row, column or box. */
export function candidatesFor(grid: Grid, index: number): number[] {
  const used = new Set(peersOf(index).map((peer) => grid[peer]));

  return Array.from({ length: SIZE }, (_, digit) => digit + 1).filter((digit) => !used.has(digit));
}

/** How many solutions the grid has, counting no further than `limit`. */
export function countSolutions(grid: Grid, limit = 2): number {
  return runSearch(grid, limit, false).count;
}

/**
 * A puzzle with exactly one solution. Cells are removed in random order and a
 * removal is kept only while the solution stays unique.
 */
export function createPuzzle(clues: number): Puzzle {
  const solution = createSolution();
  const puzzle = [...solution];
  let remaining = CELL_COUNT;

  for (const index of shuffle(Array.from({ length: CELL_COUNT }, (_, cell) => cell))) {
    if (remaining <= clues) break;
    const digit = puzzle[index] as number;
    puzzle[index] = 0;
    if (countSolutions(puzzle, 2) === 1) remaining--;
    else puzzle[index] = digit;
  }

  return { puzzle, solution };
}

/** A complete, valid board in random order. */
export function createSolution(): Grid {
  const solved = runSearch(Array<number>(CELL_COUNT).fill(0), 1, true).first;
  if (!solved) throw new Error('An empty Sudoku grid always has a solution');

  return solved;
}

/** Cells whose number also appears in the same row, column or box. */
export function findConflicts(grid: Grid): Set<number> {
  const conflicts = new Set<number>();

  for (let index = 0; index < CELL_COUNT; index++) {
    const digit = grid[index] as number;
    if (digit === 0) continue;

    for (const peer of peersOf(index)) {
      if (grid[peer] === digit) {
        conflicts.add(index);
        conflicts.add(peer);
      }
    }
  }

  return conflicts;
}

/** The next cell to reveal: the selected one if it is empty or wrong, otherwise the first that is. */
export function findHint(grid: Grid, solution: Grid, selected: null | number): Hint | null {
  const needsHelp = (index: number) => grid[index] !== solution[index];

  const index =
    selected !== null && needsHelp(selected)
      ? selected
      : Array.from({ length: CELL_COUNT }, (_, cell) => cell).find(needsHelp);

  return index === undefined ? null : { index, value: solution[index] as number };
}

export function isSolved(grid: Grid, solution: Grid): boolean {
  return grid.every((digit, index) => digit === solution[index]);
}

/** Digits (1–9) written as pencil marks in a cell's bit set. */
export function notesToDigits(notes: number): number[] {
  return Array.from({ length: SIZE }, (_, digit) => digit + 1).filter(
    (digit) => notes & (1 << digit)
  );
}

/** Every cell that shares a row, column or box with the given cell, not including itself. */
export function peersOf(index: number): number[] {
  const peers: number[] = [];

  for (let other = 0; other < CELL_COUNT; other++) {
    if (other === index) continue;
    if (
      rowOf(other) === rowOf(index) ||
      columnOf(other) === columnOf(index) ||
      boxOf(other) === boxOf(index)
    )
      peers.push(other);
  }

  return peers;
}

/** One solution of the grid, or null if it has none. */
export function solve(grid: Grid): Grid | null {
  return runSearch(grid, 1, false).first;
}

function countBits(mask: number): number {
  let count = 0;
  for (let rest = mask; rest > 0; rest &= rest - 1) count++;

  return count;
}

function runSearch(start: Grid, limit: number, randomise: boolean): SearchState {
  const state: SearchState = {
    boxes: Array<number>(SIZE).fill(0),
    columns: Array<number>(SIZE).fill(0),
    count: 0,
    first: null,
    limit,
    randomise,
    rows: Array<number>(SIZE).fill(0),
  };

  const grid = [...start];

  for (let index = 0; index < CELL_COUNT; index++) {
    const digit = grid[index] as number;
    if (digit === 0) continue;
    const bit = 1 << digit;
    // A start grid that already breaks the rules has no solutions.
    if (
      ((state.rows[rowOf(index)] as number) & bit) |
      ((state.columns[columnOf(index)] as number) & bit) |
      ((state.boxes[boxOf(index)] as number) & bit)
    )
      return state;
    (state.rows[rowOf(index)] as number) |= bit;
    (state.columns[columnOf(index)] as number) |= bit;
    (state.boxes[boxOf(index)] as number) |= bit;
  }

  search(grid, state);

  return state;
}

function search(grid: Grid, state: SearchState): void {
  if (state.count >= state.limit) return;

  // Branch on the empty cell with the fewest options: it keeps the search tiny.
  let bestIndex = -1;
  let bestMask = 0;
  let bestCount = SIZE + 1;

  for (let index = 0; index < CELL_COUNT; index++) {
    if (grid[index] !== 0) continue;

    const used =
      (state.rows[rowOf(index)] as number) |
      (state.columns[columnOf(index)] as number) |
      (state.boxes[boxOf(index)] as number);

    const mask = ~used & 0x3fe;
    const options = countBits(mask);

    if (options < bestCount) {
      bestIndex = index;
      bestMask = mask;
      bestCount = options;
      if (options <= 1) break;
    }
  }

  if (bestIndex === -1) {
    state.count++;
    state.first ??= [...grid];

    return;
  }

  if (bestCount === 0) return;

  let digits: number[] = [];
  for (let digit = 1; digit <= SIZE; digit++) if (bestMask & (1 << digit)) digits.push(digit);
  if (state.randomise) digits = shuffle(digits);

  const row = rowOf(bestIndex);
  const column = columnOf(bestIndex);
  const box = boxOf(bestIndex);

  for (const digit of digits) {
    const bit = 1 << digit;
    grid[bestIndex] = digit;
    (state.rows[row] as number) |= bit;
    (state.columns[column] as number) |= bit;
    (state.boxes[box] as number) |= bit;
    search(grid, state);
    grid[bestIndex] = 0;
    (state.rows[row] as number) &= ~bit;
    (state.columns[column] as number) &= ~bit;
    (state.boxes[box] as number) &= ~bit;
    if (state.count >= state.limit) return;
  }
}

export const toggleNote = (notes: number, digit: number) => notes ^ (1 << digit);
export const clearNote = (notes: number, digit: number) => notes & ~(1 << digit);
