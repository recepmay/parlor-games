import type { Difficulty } from '@/types/game';

import { shuffle } from '@/libraries/utilities/game/random';

export interface Cell {
  adjacent: number;
  flagged: boolean;
  mine: boolean;
  revealed: boolean;
}

export type Field = Cell[][];

export interface FieldSetup {
  columns: number;
  mines: number;
  rows: number;
}

export const SETUPS: Record<Difficulty, FieldSetup> = {
  easy: { columns: 8, mines: 8, rows: 8 },
  hard: { columns: 12, mines: 30, rows: 12 },
  medium: { columns: 10, mines: 16, rows: 10 },
};

const NEIGHBOUR_OFFSETS = [-1, 0, 1].flatMap((rowOffset) =>
  [-1, 0, 1]
    .filter((columnOffset) => rowOffset !== 0 || columnOffset !== 0)
    .map((columnOffset) => [rowOffset, columnOffset] as const)
);

export function emptyField(setup: FieldSetup): Field {
  return Array.from({ length: setup.rows }, () =>
    Array.from({ length: setup.columns }, () => ({
      adjacent: 0,
      flagged: false,
      mine: false,
      revealed: false,
    }))
  );
}

export function flagsLeft(field: Field, setup: FieldSetup): number {
  return setup.mines - field.flat().filter((cell) => cell.flagged).length;
}

export function hitMine(field: Field): boolean {
  return field.some((cells) => cells.some((cell) => cell.mine && cell.revealed));
}

export function isCleared(field: Field): boolean {
  return field.every((cells) => cells.every((cell) => cell.mine || cell.revealed));
}

/** Mines are placed on the first click, never on or next to it, so the first click always opens an area. */
export function placeMines(setup: FieldSetup, safeRow: number, safeColumn: number): Field {
  const field = emptyField(setup);
  const spots: [number, number][] = [];

  for (let row = 0; row < setup.rows; row += 1) {
    for (let column = 0; column < setup.columns; column += 1) {
      if (Math.abs(row - safeRow) > 1 || Math.abs(column - safeColumn) > 1)
        spots.push([row, column]);
    }
  }

  for (const [row, column] of shuffle(spots).slice(0, setup.mines)) {
    (field[row] as Cell[])[column] = { ...(field[row] as Cell[])[column], mine: true } as Cell;
  }

  return field.map((cells, row) =>
    cells.map((cell, column) => ({
      ...cell,
      adjacent: neighboursOf(field, row, column).filter(
        ([neighbourRow, neighbourColumn]) => (field[neighbourRow] as Cell[])[neighbourColumn]?.mine
      ).length,
    }))
  );
}

/** Opens a cell. A cell with no mines around it opens its neighbours too. */
export function reveal(field: Field, row: number, column: number): Field {
  const next = field.map((cells) => cells.map((cell) => ({ ...cell })));
  const pending: [number, number][] = [[row, column]];

  while (pending.length > 0) {
    const [currentRow, currentColumn] = pending.pop() as [number, number];
    const cell = (next[currentRow] as Cell[])[currentColumn] as Cell;
    if (cell.revealed || cell.flagged) continue;
    cell.revealed = true;
    if (cell.adjacent === 0 && !cell.mine)
      pending.push(...neighboursOf(next, currentRow, currentColumn));
  }

  return next;
}

/**
 * Opens everything around a number that has all its flags. The other squares have to be safe then,
 * unless a flag is wrong. Returns the same field when there is nothing to open.
 */
export function revealAround(field: Field, row: number, column: number): Field {
  const cell = field[row]?.[column];
  if (!cell?.revealed || cell.adjacent === 0) return field;
  const around = neighboursOf(field, row, column);

  const cellOf = ([aroundRow, aroundColumn]: [number, number]) =>
    (field[aroundRow] as Cell[])[aroundColumn] as Cell;

  if (around.filter((place) => cellOf(place).flagged).length !== cell.adjacent) return field;

  return around
    .filter((place) => !cellOf(place).flagged && !cellOf(place).revealed)
    .reduce((opened, place) => reveal(opened, ...place), field);
}

export function toggleFlag(field: Field, row: number, column: number): Field {
  return field.map((cells, rowIndex) =>
    cells.map((cell, columnIndex) =>
      rowIndex === row && columnIndex === column && !cell.revealed
        ? { ...cell, flagged: !cell.flagged }
        : cell
    )
  );
}

function neighboursOf(field: Field, row: number, column: number): [number, number][] {
  return NEIGHBOUR_OFFSETS.map(
    ([rowOffset, columnOffset]) => [row + rowOffset, column + columnOffset] as [number, number]
  ).filter(
    ([neighbourRow, neighbourColumn]) => field[neighbourRow]?.[neighbourColumn] !== undefined
  );
}
