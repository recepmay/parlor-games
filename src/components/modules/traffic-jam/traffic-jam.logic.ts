import type { Difficulty } from '@/types/game';

import { type LevelRecipe, LEVELS } from '@/components/modules/traffic-jam/traffic-jam.levels';
import { pick } from '@/libraries/utilities/random';

export const SIZE = 6;
export const EXIT_ROW = 2;
export const TARGET_ID = 'target';

export interface Level {
  /** The fewest slides that solve it. A slide may cover several cells. */
  minimumSlides: number;
  vehicles: Vehicle[];
}

export type Orientation = 'horizontal' | 'vertical';

/** Moves a vehicle along its own line. Positive steps go right or down, negative left or up. */
export interface Slide {
  id: string;
  steps: number;
}

export interface Vehicle {
  column: number;
  id: string;
  length: number;
  orientation: Orientation;
  row: number;
}

export const isTarget = (vehicle: Vehicle) => vehicle.id === TARGET_ID;

interface Move {
  slide: Slide;
  vehicles: Vehicle[];
}

/** The board cells a vehicle covers, as row * SIZE + column. */
export function cellsOf(vehicle: Vehicle): number[] {
  return Array.from({ length: vehicle.length }, (_, offset) =>
    vehicle.orientation === 'horizontal'
      ? vehicle.row * SIZE + vehicle.column + offset
      : (vehicle.row + offset) * SIZE + vehicle.column
  );
}

/** How many cells a vehicle can move in a direction before it is blocked (+1 = right or down). */
export function freeCells(vehicles: readonly Vehicle[], id: string, direction: -1 | 1): number {
  const vehicle = vehicles.find((candidate) => candidate.id === id);
  if (!vehicle) return 0;
  const occupied = occupiedCells(vehicles, id);
  const horizontal = vehicle.orientation === 'horizontal';
  const start = horizontal ? vehicle.column : vehicle.row;
  let free = 0;
  for (;;) {
    const edge = direction === 1 ? start + vehicle.length + free : start - 1 - free;
    if (edge < 0 || edge >= SIZE) break;
    const cell = horizontal ? vehicle.row * SIZE + edge : edge * SIZE + vehicle.column;
    if (occupied.has(cell)) break;
    free++;
  }
  return free;
}

/** The target car is solved once it reaches the right-hand edge, where the exit is. */
export function isSolved(vehicles: readonly Vehicle[]): boolean {
  const target = vehicles.find(isTarget);
  return target !== undefined && target.column + target.length === SIZE;
}

/** The vehicles after a slide, or null if it is illegal: not a move, blocked, or off the board. */
export function slideVehicle(
  vehicles: readonly Vehicle[],
  id: string,
  steps: number
): null | Vehicle[] {
  if (!Number.isInteger(steps) || steps === 0) return null;
  const direction = steps > 0 ? 1 : -1;
  if (Math.abs(steps) > freeCells(vehicles, id, direction)) return null;
  return vehicles.map((vehicle) => {
    if (vehicle.id !== id) return vehicle;
    return vehicle.orientation === 'horizontal'
      ? { ...vehicle, column: vehicle.column + steps }
      : { ...vehicle, row: vehicle.row + steps };
  });
}

/** Breadth-first search for the shortest list of slides that frees the target car. */
export function solve(start: readonly Vehicle[]): null | Slide[] {
  const startKey = stateKey(start);
  const boards = new Map<string, Vehicle[]>([[startKey, [...start]]]);
  const parents = new Map<string, { previous: string; slide: Slide }>();
  const queue: string[] = [startKey];

  for (let head = 0; head < queue.length; head++) {
    const key = queue[head] as string;
    const current = boards.get(key) as Vehicle[];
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
      const nextKey = stateKey(move.vehicles);
      if (boards.has(nextKey)) continue;
      boards.set(nextKey, move.vehicles);
      parents.set(nextKey, { previous: key, slide: move.slide });
      queue.push(nextKey);
    }
  }
  return null;
}

/** Every board one slide away from this one. Slides are reversible, so this goes both ways. */
function movesFrom(vehicles: readonly Vehicle[]): Move[] {
  const moves: Move[] = [];
  for (const vehicle of vehicles) {
    for (const direction of [-1, 1] as const) {
      const reach = freeCells(vehicles, vehicle.id, direction);
      for (let distance = 1; distance <= reach; distance++) {
        const steps = distance * direction;
        moves.push({
          slide: { id: vehicle.id, steps },
          vehicles: slideVehicle(vehicles, vehicle.id, steps) as Vehicle[],
        });
      }
    }
  }
  return moves;
}

function occupiedCells(vehicles: readonly Vehicle[], ignoreId?: string): Set<number> {
  return new Set(
    vehicles.filter((vehicle) => vehicle.id !== ignoreId).flatMap((vehicle) => cellsOf(vehicle))
  );
}

function stateKey(vehicles: readonly Vehicle[]): string {
  return vehicles
    .map((vehicle) => (vehicle.orientation === 'horizontal' ? vehicle.column : vehicle.row))
    .join('');
}

const EMPTY_CELL = '.';
const TARGET_SYMBOL = 'T';

/** A random level of the chosen difficulty. */
export function createLevel(difficulty: Difficulty): Level {
  const recipe: LevelRecipe = pick(LEVELS[difficulty]);
  return { minimumSlides: recipe.minimumSlides, vehicles: parseBoard(recipe.board) };
}

/** Reads a board string (see traffic-jam.levels.ts) into vehicles. */
export function parseBoard(board: string): Vehicle[] {
  const cellsBySymbol = new Map<string, number[]>();
  [...board].forEach((symbol, cell) => {
    if (symbol === EMPTY_CELL) return;
    cellsBySymbol.set(symbol, [...(cellsBySymbol.get(symbol) ?? []), cell]);
  });
  return [...cellsBySymbol.entries()]
    .map(([symbol, cells]): Vehicle => {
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
