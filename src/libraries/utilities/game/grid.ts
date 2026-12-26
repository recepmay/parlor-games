/**
 * Square boards are kept as one list of cells, row after row. These turn a cell number into its row
 * and column, and back. `size` is the number of columns.
 */
export const cellAt = (size: number, row: number, column: number): number => row * size + column;

export const rowOf = (size: number, cell: number): number => Math.floor(cell / size);

export const columnOf = (size: number, cell: number): number => cell % size;

const NEIGHBOUR_STEPS = [
  { columns: 0, rows: -1 },
  { columns: 0, rows: 1 },
  { columns: -1, rows: 0 },
  { columns: 1, rows: 0 },
] as const;

/** The cells above, below, left and right of a cell, as far as they are on the board. */
export function neighboursOf(size: number, cell: number): number[] {
  return NEIGHBOUR_STEPS.flatMap(({ columns, rows }) => {
    const row = rowOf(size, cell) + rows;
    const column = columnOf(size, cell) + columns;
    const isOnBoard = row >= 0 && row < size && column >= 0 && column < size;

    return isOnBoard ? [cellAt(size, row, column)] : [];
  });
}
