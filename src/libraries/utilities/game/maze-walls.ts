/** One interior wall, with its end points measured in cells from the top left corner. */
export interface WallSegment {
  endColumn: number;
  endRow: number;
  /** Identifies the wall from either side of it. */
  key: string;
  startColumn: number;
  startRow: number;
}

/** Every interior wall once. The border around the maze is not included. */
export function interiorWalls(maze: Maze): WallSegment[] {
  const walls: WallSegment[] = [];

  for (let cell = 0; cell < maze.columns * maze.rows; cell++) {
    const column = cell % maze.columns;
    const row = Math.floor(cell / maze.columns);

    if (column < maze.columns - 1 && !isOpen(maze, cell, 'east')) {
      walls.push({
        endColumn: column + 1,
        endRow: row + 1,
        key: `${cell}:east`,
        startColumn: column + 1,
        startRow: row,
      });
    }

    if (row < maze.rows - 1 && !isOpen(maze, cell, 'south')) {
      walls.push({
        endColumn: column + 1,
        endRow: row + 1,
        key: `${cell}:south`,
        startColumn: column,
        startRow: row + 1,
      });
    }
  }

  return walls;
}

/**
 * The key of the wall on one side of a cell, or null at the edge of the maze. The same wall has
 * the same key whichever of the two cells beside it is asked, so a wall bumped from one side is
 * found from the other.
 */
export function wallKey(maze: Maze, cell: number, direction: Direction): null | string {
  const next = neighbourCell(maze, cell, direction);
  if (next === null) return null;

  return direction === 'east' || direction === 'south'
    ? `${cell}:${direction}`
    : `${next}:${opposite(direction)}`;
}

const opposite = (direction: Direction): Direction =>
  ({ east: 'west', north: 'south', south: 'north', west: 'east' })[direction] as Direction;

import { type Direction, isOpen, type Maze, neighbourCell } from '@/libraries/utilities/game/maze';
