import type { Difficulty } from '@/types/game';

import { pick } from '@/libraries/utilities/game/random';

import { type LevelRecipe, LEVELS } from './tight-harbour.levels';

export const SIZE = 6;
const TARGET_ID = 'target';

export interface Boat {
  column: number;
  id: string;
  length: number;
  orientation: Orientation;
  row: number;
}

export interface Level {
  boats: Boat[];
  /** The fewest slides that solve it. A slide may cover several cells. */
  minimumSlides: number;
}

export type Orientation = 'horizontal' | 'vertical';

/** Moves a boat along its own line. Positive steps go right or down, negative left or up. */
export interface Slide {
  id: string;
  steps: number;
}

export const isTarget = (boat: Boat) => boat.id === TARGET_ID;

interface Move {
  boats: Boat[];
  slide: Slide;
}

/** The board cells a boat covers, as row * SIZE + column. */
export function cellsOf(boat: Boat): number[] {
  return Array.from({ length: boat.length }, (_, offset) =>
    boat.orientation === 'horizontal'
      ? boat.row * SIZE + boat.column + offset
      : (boat.row + offset) * SIZE + boat.column
  );
}

/** How many cells a boat can move in a direction before it is blocked (+1 = right or down). */
export function freeCells(boats: readonly Boat[], id: string, direction: -1 | 1): number {
  const boat = boats.find((candidate) => candidate.id === id);
  if (!boat) return 0;
  const occupied = occupiedCells(boats, id);
  const horizontal = boat.orientation === 'horizontal';
  const start = horizontal ? boat.column : boat.row;
  let free = 0;

  for (;;) {
    const edge = direction === 1 ? start + boat.length + free : start - 1 - free;
    if (edge < 0 || edge >= SIZE) break;
    const cell = horizontal ? boat.row * SIZE + edge : edge * SIZE + boat.column;
    if (occupied.has(cell)) break;
    free++;
  }

  return free;
}

/** The target boat is solved once it reaches the right-hand edge, where the exit is. */
export function isSolved(boats: readonly Boat[]): boolean {
  const target = boats.find(isTarget);

  return target !== undefined && target.column + target.length === SIZE;
}

/** The boats after a slide, or null if it is illegal: not a move, blocked, or off the board. */
export function slideBoat(boats: readonly Boat[], id: string, steps: number): Boat[] | null {
  if (!Number.isInteger(steps) || steps === 0) return null;
  const direction = steps > 0 ? 1 : -1;
  if (Math.abs(steps) > freeCells(boats, id, direction)) return null;

  return boats.map((boat) => {
    if (boat.id !== id) return boat;

    return boat.orientation === 'horizontal'
      ? { ...boat, column: boat.column + steps }
      : { ...boat, row: boat.row + steps };
  });
}

/** Breadth-first search for the shortest list of slides that frees the target boat. */
export function solve(start: readonly Boat[]): null | Slide[] {
  const startKey = stateKey(start);
  const boards = new Map<string, Boat[]>([[startKey, [...start]]]);
  const parents = new Map<string, { previous: string; slide: Slide }>();
  const queue: string[] = [startKey];

  for (let head = 0; head < queue.length; head++) {
    const key = queue[head] as string;
    const current = boards.get(key) as Boat[];

    if (isSolved(current)) {
      const path: Slide[] = [];

      for (let step = key; step !== startKey;) {
        const parent = parents.get(step) as { previous: string; slide: Slide };
        path.unshift(parent.slide);
        step = parent.previous;
      }

      return path;
    }

    for (const move of movesFrom(current)) {
      const nextKey = stateKey(move.boats);
      if (boards.has(nextKey)) continue;
      boards.set(nextKey, move.boats);
      parents.set(nextKey, { previous: key, slide: move.slide });
      queue.push(nextKey);
    }
  }

  return null;
}

/** Every board one slide away from this one. Slides are reversible, so this goes both ways. */
function movesFrom(boats: readonly Boat[]): Move[] {
  const moves: Move[] = [];

  for (const boat of boats) {
    for (const direction of [-1, 1] as const) {
      const reach = freeCells(boats, boat.id, direction);

      for (let distance = 1; distance <= reach; distance++) {
        const steps = distance * direction;
        moves.push({
          boats: slideBoat(boats, boat.id, steps) as Boat[],
          slide: { id: boat.id, steps },
        });
      }
    }
  }

  return moves;
}

function occupiedCells(boats: readonly Boat[], ignoreId?: string): Set<number> {
  return new Set(boats.filter((boat) => boat.id !== ignoreId).flatMap((boat) => cellsOf(boat)));
}

function stateKey(boats: readonly Boat[]): string {
  return boats.map((boat) => (boat.orientation === 'horizontal' ? boat.column : boat.row)).join('');
}

const EMPTY_CELL = '.';
const TARGET_SYMBOL = 'T';

/** A random level of the chosen difficulty. */
export function createLevel(difficulty: Difficulty): Level {
  const recipe: LevelRecipe = pick(LEVELS[difficulty]);

  return { boats: parseBoard(recipe.board), minimumSlides: recipe.minimumSlides };
}

/** Reads a board string (see tight-harbour.levels.ts) into boats. */
export function parseBoard(board: string): Boat[] {
  const cellsBySymbol = new Map<string, number[]>();
  [...board].forEach((symbol, cell) => {
    if (symbol === EMPTY_CELL) return;
    cellsBySymbol.set(symbol, [...(cellsBySymbol.get(symbol) ?? []), cell]);
  });

  return [...cellsBySymbol.entries()]
    .map(([symbol, cells]): Boat => {
      const first = cells[0] as number;
      const orientation: Orientation = cells[1] === first + 1 ? 'horizontal' : 'vertical';

      return {
        column: first % SIZE,
        id: symbol === TARGET_SYMBOL ? TARGET_ID : symbol,
        length: cells.length,
        orientation,
        row: Math.floor(first / SIZE),
      };
    })
    .sort((first, second) => Number(isTarget(second)) - Number(isTarget(first)));
}
