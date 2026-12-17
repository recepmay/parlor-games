import type { Difficulty } from '@/types/game';

import { randomInt } from '@/libraries/utilities/random';

/** A colour is its index in the palette: 0 up to the level's colour count minus one. */
export type Grid = number[];

export interface Setup {
  colors: number;
  /** How many moves beyond the greedy solver's count the player is given. */
  extraMoves: number;
  size: number;
}

export const SETUPS: Record<Difficulty, Setup> = {
  easy: { colors: 5, extraMoves: 8, size: 8 },
  hard: { colors: 6, extraMoves: 3, size: 14 },
  medium: { colors: 6, extraMoves: 6, size: 12 },
};

/** A glyph for every colour, so no colour is told apart by hue alone. */
export const COLOR_SYMBOLS = ['●', '▲', '■', '◆', '★', '✚'] as const;
export const COLOR_COUNT = COLOR_SYMBOLS.length;

const NEIGHBOUR_OFFSETS = [
  { columnStep: 0, rowStep: -1 },
  { columnStep: 0, rowStep: 1 },
  { columnStep: -1, rowStep: 0 },
  { columnStep: 1, rowStep: 0 },
] as const;

export function createGrid(size: number, colors: number): Grid {
  return Array.from({ length: size * size }, () => randomInt(0, colors));
}

/** The side length of a square grid. */
export const sizeOf = (grid: Grid) => Math.round(Math.sqrt(grid.length));

/** The grid after the corner block is repainted. Choosing its own colour changes nothing. */
export function flood(grid: Grid, color: number): Grid {
  if (grid[0] === color) return grid;
  const painted = [...grid];
  for (const cell of floodedCells(grid)) painted[cell] = color;
  return painted;
}

/** The connected block of one colour that includes the top-left corner. */
export function floodedCells(grid: Grid): Set<number> {
  const size = sizeOf(grid);
  const floodColor = grid[0] as number;
  const flooded = new Set<number>([0]);
  const pending = [0];
  while (pending.length > 0) {
    const cell = pending.pop() as number;
    for (const neighbour of neighboursOf(cell, size)) {
      if (flooded.has(neighbour) || grid[neighbour] !== floodColor) continue;
      flooded.add(neighbour);
      pending.push(neighbour);
    }
  }
  return flooded;
}

function neighboursOf(cell: number, size: number): number[] {
  const row = Math.floor(cell / size);
  const column = cell % size;
  return NEIGHBOUR_OFFSETS.flatMap(({ columnStep, rowStep }) => {
    const neighbourRow = row + rowStep;
    const neighbourColumn = column + columnStep;
    const insideBoard =
      neighbourRow >= 0 && neighbourRow < size && neighbourColumn >= 0 && neighbourColumn < size;
    return insideBoard ? [neighbourRow * size + neighbourColumn] : [];
  });
}

export const isFlooded = (grid: Grid) => grid.every((color) => color === grid[0]);

export interface Level {
  grid: Grid;
  moveLimit: number;
}

/** Whether painting this colour would absorb at least one more cell. */
export function absorbsCells(grid: Grid, color: number): boolean {
  return color !== grid[0] && floodedCells(flood(grid, color)).size > floodedCells(grid).size;
}

/** The colour that grows the flooded block the most right now, or null if the grid is flooded. */
export function bestColor(grid: Grid, colors: number): null | number {
  let best: null | number = null;
  let bestSize = 0;
  for (let color = 0; color < colors; color++) {
    if (!absorbsCells(grid, color)) continue;
    const size = floodedCells(flood(grid, color)).size;
    if (size > bestSize) {
      best = color;
      bestSize = size;
    }
  }
  return best;
}

/**
 * A random grid and a move limit. The limit is what the greedy solver needs plus a
 * little slack, so every level can be won.
 */
export function createLevel(difficulty: Difficulty): Level {
  const { colors, extraMoves, size } = SETUPS[difficulty];
  for (;;) {
    const grid = createGrid(size, colors);
    if (isFlooded(grid)) continue;
    return { grid, moveLimit: greedyMoves(grid, colors) + extraMoves };
  }
}

/** How many moves a simple "grow the most each time" player needs. */
export function greedyMoves(grid: Grid, colors: number): number {
  let current = grid;
  let moves = 0;
  for (let color = bestColor(current, colors); color !== null; color = bestColor(current, colors)) {
    current = flood(current, color);
    moves++;
  }
  return moves;
}
