import type { Difficulty } from '@/types/game';

import { chance } from '@/libraries/utilities/game/random';

export const SETUPS: Record<Difficulty, { size: number }> = {
  easy: { size: 5 },
  hard: { size: 10 },
  medium: { size: 8 },
};

/** What the player has put in a cell. */
export const CELL_EMPTY = 0;
export const CELL_FILLED = 1;
export const CELL_MARKED = 2;
export type CellState = typeof CELL_EMPTY | typeof CELL_FILLED | typeof CELL_MARKED;

export interface Clues {
  columns: number[][];
  rows: number[][];
}

/** A picture is a square of cells, row by row. True is a filled cell. */
export type Picture = boolean[];

export type Tool = 'fill' | 'mark';

const FILL_CHANCE = 0.62;
const MAX_ATTEMPTS = 400;

type Known = (boolean | null)[];

export function cluesFor(picture: Picture, size: number): Clues {
  return {
    columns: Array.from({ length: size }, (_, column) =>
      lineClues(columnOf(picture, size, column))
    ),
    rows: Array.from({ length: size }, (_, row) => lineClues(rowOf(picture, size, row))),
  };
}

export function columnOf(picture: Picture, size: number, column: number): boolean[] {
  return Array.from({ length: size }, (_, row) => picture[row * size + column] as boolean);
}

/**
 * A random mirrored picture. Pictures with a blank row or column are skipped, and
 * so are pictures that cannot be solved by logic, so no puzzle ever needs a guess.
 */
export function createPicture(size: number): Picture {
  let picture: Picture = [];

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    picture = Array<boolean>(size * size).fill(false);

    for (let row = 0; row < size; row++) {
      for (let column = 0; column < Math.ceil(size / 2); column++) {
        const filled = chance(FILL_CHANCE);
        picture[row * size + column] = filled;
        picture[row * size + (size - 1 - column)] = filled;
      }
    }

    if (hasEmptyLine(picture, size)) continue;
    if (solveByLogic(size, cluesFor(picture, size))) return picture;
  }

  return picture;
}

/** Clicking fills (or empties) with the fill tool, and marks (or clears) with the mark tool. */
export function cycleCell(state: CellState, tool: Tool): CellState {
  if (tool === 'fill') return state === CELL_FILLED ? CELL_EMPTY : CELL_FILLED;

  return state === CELL_MARKED ? CELL_EMPTY : CELL_MARKED;
}

/** The cells a player has filled, ignoring marks. */
export function filledCells(cells: readonly CellState[]): Picture {
  return cells.map((cell) => cell === CELL_FILLED);
}

/** The lengths of the runs of filled cells in a line. An empty line is [0]. */
export function lineClues(line: readonly boolean[]): number[] {
  const runs: number[] = [];
  let run = 0;

  for (const filled of line) {
    if (filled) run++;
    else if (run > 0) {
      runs.push(run);
      run = 0;
    }
  }

  if (run > 0) runs.push(run);

  return runs.length > 0 ? runs : [0];
}

/** Whether a single line already shows its clue, used to dim satisfied clues. */
export function lineMatches(line: readonly boolean[], clue: readonly number[]): boolean {
  return lineClues(line).join(',') === clue.join(',');
}

/** Whether the filled cells give exactly the clues. Any picture that does is a valid answer. */
export function matchesClues(filled: Picture, size: number, clues: Clues): boolean {
  const current = cluesFor(filled, size);

  const same = (first: number[][], second: number[][]) =>
    first.every((line, index) => line.join(',') === (second[index] ?? []).join(','));

  return same(current.rows, clues.rows) && same(current.columns, clues.columns);
}

export function rowOf(picture: Picture, size: number, row: number): boolean[] {
  return picture.slice(row * size, row * size + size);
}

/**
 * Solves by logic alone, one line at a time: a cell is settled when every possible
 * arrangement of its row (or column) agrees on it. Returns the picture if it can be
 * fully deduced this way, which also proves the answer is unique.
 */
export function solveByLogic(size: number, clues: Clues): null | Picture {
  const known: Known = Array<boolean | null>(size * size).fill(null);
  let changed = true;

  while (changed) {
    changed = false;

    for (let lineIndex = 0; lineIndex < size * 2; lineIndex++) {
      const isRow = lineIndex < size;
      const index = isRow ? lineIndex : lineIndex - size;

      const positions = Array.from({ length: size }, (_, offset) =>
        isRow ? index * size + offset : offset * size + index
      );

      const options = arrangements(
        (isRow ? clues.rows[index] : clues.columns[index]) as number[],
        positions.map((position) => known[position] as boolean | null)
      );

      if (options.length === 0) return null;
      positions.forEach((position, offset) => {
        if (known[position] !== null) return;
        const first = (options[0] as boolean[])[offset] as boolean;

        if (options.every((option) => option[offset] === first)) {
          known[position] = first;
          changed = true;
        }
      });
    }
  }

  return known.every((cell) => cell !== null) ? (known as Picture) : null;
}

/** Every way to lay a clue's runs into a line without contradicting what is already known. */
function arrangements(clue: readonly number[], known: Known): boolean[][] {
  const length = known.length;
  const runs = clue[0] === 0 ? [] : clue;
  const results: boolean[][] = [];

  const place = (runIndex: number, start: number, line: boolean[]) => {
    if (runIndex === runs.length) {
      const finished = [...line, ...Array<boolean>(length - line.length).fill(false)];
      if (finished.every((cell, index) => known[index] === null || known[index] === cell))
        results.push(finished);

      return;
    }

    const run = runs[runIndex] as number;
    const remaining = runs.slice(runIndex + 1).reduce((sum, value) => sum + value + 1, 0);

    for (let begin = start; begin + run + remaining <= length; begin++) {
      const next = [
        ...line,
        ...Array<boolean>(begin - line.length).fill(false),
        ...Array<boolean>(run).fill(true),
      ];

      if (begin + run < length) next.push(false);
      place(runIndex + 1, next.length, next);
    }
  };

  place(0, 0, []);

  return results;
}

function hasEmptyLine(picture: Picture, size: number): boolean {
  const { columns, rows } = cluesFor(picture, size);

  return [...rows, ...columns].some((clue) => clue[0] === 0);
}
