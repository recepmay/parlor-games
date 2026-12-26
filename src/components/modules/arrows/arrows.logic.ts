import type { Difficulty } from '@/types/game';

export interface Arrow {
  /** The cells the arrow covers, from its tail to its head. */
  cells: Cell[];
  /** The way the head points, which is the way the arrow slides out. */
  direction: Direction;
  id: number;
}

export interface Cell {
  column: number;
  row: number;
}

export type Direction = 'down' | 'left' | 'right' | 'up';

export interface Puzzle {
  arrows: Arrow[];
  size: number;
}

export const GRID_SIZES = [5, 6, 7, 8, 9, 10] as const;
export type GridSize = (typeof GRID_SIZES)[number];
export const DEFAULT_GRID_SIZE: GridSize = 7;

interface Setup {
  /** Placing stops once the arrows cover this share of the grid. */
  coverage: number;
  maximumLength: number;
  minimumLength: number;
  /** The chance that the next step turns a corner. */
  turnChance: number;
}

const SETUPS: Record<Difficulty, Setup> = {
  easy: { coverage: 0.3, maximumLength: 4, minimumLength: 2, turnChance: 0.1 },
  hard: { coverage: 0.55, maximumLength: 8, minimumLength: 3, turnChance: 0.4 },
  medium: { coverage: 0.42, maximumLength: 6, minimumLength: 2, turnChance: 0.25 },
};

const STEPS: Record<Direction, Cell> = {
  down: { column: 0, row: 1 },
  left: { column: -1, row: 0 },
  right: { column: 1, row: 0 },
  up: { column: 0, row: -1 },
};

const DIRECTIONS = Object.keys(STEPS) as Direction[];

const PLACEMENT_ATTEMPTS_PER_CELL = 12;

export const cellKey = (cell: Cell): string => `${cell.row},${cell.column}`;

const isInside = (cell: Cell, size: number): boolean =>
  cell.row >= 0 && cell.row < size && cell.column >= 0 && cell.column < size;

const stepFrom = (cell: Cell, direction: Direction): Cell => ({
  column: cell.column + STEPS[direction].column,
  row: cell.row + STEPS[direction].row,
});

const oppositeOf = (direction: Direction): Direction =>
  ({ down: 'up', left: 'right', right: 'left', up: 'down' })[direction] as Direction;

/** The arrows that block this one: those in front of its head. */
export function blockersOf(arrow: Arrow, remaining: readonly Arrow[], size: number): Arrow[] {
  const ahead = new Set(pathAhead(arrow, size).map(cellKey));

  return remaining.filter(
    (other) => other.id !== arrow.id && other.cells.some((cell) => ahead.has(cellKey(cell)))
  );
}

/** An arrow can slide out when no remaining arrow is in front of its head. */
export function canLeave(arrow: Arrow, remaining: readonly Arrow[], size: number): boolean {
  const occupied = new Set(
    remaining.filter((other) => other.id !== arrow.id).flatMap((other) => other.cells.map(cellKey))
  );

  return pathAhead(arrow, size).every((cell) => !occupied.has(cellKey(cell)));
}

/**
 * Places arrows one after another. A new arrow never covers a cell that an earlier arrow
 * covers or slides over, so taking the arrows out in the order they were placed always works.
 * That order is a solution, and taking an arrow out never blocks another one, so a puzzle can
 * never be spoiled by tapping in the wrong order.
 */
export function createPuzzle(
  size: number,
  difficulty: Difficulty,
  random: () => number = Math.random
): Puzzle {
  const setup = SETUPS[difficulty];
  const taken = new Set<string>();
  const arrows: Arrow[] = [];
  let covered = 0;
  const attempts = size * size * PLACEMENT_ATTEMPTS_PER_CELL;

  for (let attempt = 0; attempt < attempts && covered < setup.coverage * size * size; attempt++) {
    const length =
      setup.minimumLength + Math.floor(random() * (setup.maximumLength - setup.minimumLength + 1));

    const cells = walk((cell) => !taken.has(cellKey(cell)), size, length, setup.turnChance, random);
    if (!cells) continue;
    const arrow: Arrow = { cells, direction: directionOfHead(cells), id: arrows.length };
    const ahead = pathAhead(arrow, size);
    const ownCells = new Set(cells.map(cellKey));
    if (ahead.some((cell) => ownCells.has(cellKey(cell)))) continue;
    for (const cell of [...cells, ...ahead]) taken.add(cellKey(cell));
    arrows.push(arrow);
    covered += cells.length;
  }

  return { arrows, size };
}

/** One arrow that can leave now, or null once every arrow is gone. */
export function findHint(remaining: readonly Arrow[], size: number): Arrow | null {
  return remaining.find((arrow) => canLeave(arrow, remaining, size)) ?? null;
}

/** The cells in front of the arrow's head, up to the edge of the grid. */
export function pathAhead(arrow: Arrow, size: number): Cell[] {
  const path: Cell[] = [];
  let cell = stepFrom(arrow.cells[arrow.cells.length - 1] as Cell, arrow.direction);

  while (isInside(cell, size)) {
    path.push(cell);
    cell = stepFrom(cell, arrow.direction);
  }

  return path;
}

function directionOfHead(cells: readonly Cell[]): Direction {
  const head = cells[cells.length - 1] as Cell;
  const before = cells[cells.length - 2] as Cell;

  return DIRECTIONS.find(
    (direction) =>
      STEPS[direction].column === head.column - before.column &&
      STEPS[direction].row === head.row - before.row
  ) as Direction;
}

/** A wandering line of free cells, or null if it gets stuck before it is long enough. */
function walk(
  free: (cell: Cell) => boolean,
  size: number,
  length: number,
  turnChance: number,
  random: () => number
): Cell[] | null {
  const start = { column: Math.floor(random() * size), row: Math.floor(random() * size) };
  if (!free(start)) return null;
  const cells = [start];
  let direction = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)] as Direction;

  while (cells.length < length) {
    const last = cells[cells.length - 1] as Cell;
    const wantsTurn = cells.length > 1 && random() < turnChance;

    const choices = DIRECTIONS.filter(
      (option) => option !== oppositeOf(direction) && (wantsTurn ? option !== direction : true)
    );

    const options = (wantsTurn ? choices : [direction, ...choices]).filter((option) => {
      const next = stepFrom(last, option);

      return (
        isInside(next, size) && free(next) && !cells.some((cell) => cellKey(cell) === cellKey(next))
      );
    });

    if (options.length === 0) return null;
    direction = options[Math.floor(random() * options.length)] as Direction;
    cells.push(stepFrom(last, direction));
  }

  return cells;
}
