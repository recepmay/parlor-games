import type { Difficulty } from '@/types/game';

import { pick, randomInt, shuffle } from '@/libraries/utilities/game/random';

export const SIZE = 6;

/** Two ships, as in the original brief: one of length 3 and one of length 2. */
export const SHIP_LENGTHS: readonly number[] = [3, 2];

export type Orientation = 'h' | 'v';

export interface Ship {
  cells: readonly number[];
  id: number;
  length: number;
}

export type Shot = 'hit' | 'miss' | null;

export type Shots = readonly Shot[];

export const emptyShots = (): Shots => Array<Shot>(SIZE * SIZE).fill(null);

export function overlaps(ships: readonly Ship[], cells: readonly number[]): boolean {
  return ships.some((ship) => ship.cells.some((cell) => cells.includes(cell)));
}

export function randomFleet(): Ship[] {
  const ships: Ship[] = [];
  SHIP_LENGTHS.forEach((length, id) => {
    for (;;) {
      const cells = shipCells(randomInt(0, SIZE * SIZE), length, pick<Orientation>(['h', 'v']));

      if (cells && !overlaps(ships, cells)) {
        ships.push({ cells, id, length });
        break;
      }
    }
  });

  return ships;
}

/** Cells covered by a ship starting at `start`, or null if it would leave the grid. */
export function shipCells(
  start: number,
  length: number,
  orientation: Orientation
): null | number[] {
  const row = Math.floor(start / SIZE);
  const col = start % SIZE;
  const cells: number[] = [];

  for (let index = 0; index < length; index++) {
    const cellRow = orientation === 'v' ? row + index : row;
    const cell = orientation === 'h' ? col + index : col;
    if (cellRow >= SIZE || cell >= SIZE) return null;
    cells.push(cellRow * SIZE + cell);
  }

  return cells;
}

export const isSunk = (ship: Ship, shots: Shots) =>
  ship.cells.every((cell) => shots[cell] === 'hit');

export const allSunk = (ships: readonly Ship[], shots: Shots) =>
  ships.every((ship) => isSunk(ship, shots));

export interface FireResult {
  result: 'hit' | 'miss' | 'sunk';
  shots: Shots;
  sunk?: Ship;
}

/**
 * What the shooter knows: its own shots, which cells belong to ships it has already sunk,
 * and the lengths of ships still afloat. It never sees the opponent's layout.
 */
export interface Knowledge {
  remainingLengths: readonly number[];
  shots: Shots;
  sunkCells: ReadonlySet<number>;
}

export function chooseShot(knowledge: Knowledge, difficulty: Difficulty): number {
  const open = untargeted(knowledge.shots);
  if (difficulty === 'easy') return pick(open);

  if (difficulty === 'medium') {
    const candidates = openHits(knowledge)
      .flatMap(neighbours)
      .filter((index) => knowledge.shots[index] === null);

    if (candidates.length) return pick(candidates);
    const parity = open.filter((index) => (Math.floor(index / SIZE) + (index % SIZE)) % 2 === 0);

    return pick(parity.length ? parity : open);
  }

  const density = densityMap(knowledge);
  const best = Math.max(...open.map((index) => density[index] as number));

  return pick(shuffle(open).filter((index) => density[index] === best));
}

/** Resolves one shot. Throws if the cell was already targeted. */
export function fire(ships: readonly Ship[], shots: Shots, index: number): FireResult {
  if (shots[index] !== null) throw new Error('Cell already targeted');
  const target = ships.find((ship) => ship.cells.includes(index));

  const next = shots.map((shot, shotIndex) =>
    shotIndex === index ? (target ? 'hit' : 'miss') : shot
  ) as Shot[];

  if (!target) return { result: 'miss', shots: next };

  return isSunk(target, next)
    ? { result: 'sunk', shots: next, sunk: target }
    : { result: 'hit', shots: next };
}

export function untargeted(shots: Shots): number[] {
  return shots.flatMap((shot, index) => (shot === null ? [index] : []));
}

/** For each cell, how many placements of the remaining ships could still cover it. */
function densityMap(knowledge: Knowledge): number[] {
  const density = Array<number>(SIZE * SIZE).fill(0);
  const hits = new Set(openHits(knowledge));

  for (const length of knowledge.remainingLengths) {
    for (let start = 0; start < SIZE * SIZE; start++) {
      for (const orientation of ['h', 'v'] as const) {
        const cells = shipCells(start, length, orientation);
        if (!cells) continue;
        if (cells.some((cell) => knowledge.shots[cell] === 'miss' || knowledge.sunkCells.has(cell)))
          continue;
        const covered = cells.filter((cell) => hits.has(cell)).length;
        const weight = covered > 0 ? 25 ** covered : 1; // placements that explain known hits are far likelier
        for (const cell of cells)
          if (knowledge.shots[cell] === null) density[cell] = (density[cell] as number) + weight;
      }
    }
  }

  return density;
}

function neighbours(index: number): number[] {
  const row = Math.floor(index / SIZE);
  const col = index % SIZE;
  const result: number[] = [];
  if (row > 0) result.push(index - SIZE);
  if (row < SIZE - 1) result.push(index + SIZE);
  if (col > 0) result.push(index - 1);
  if (col < SIZE - 1) result.push(index + 1);

  return result;
}

/** Hits that belong to a ship that has not been sunk yet. */
function openHits(knowledge: Knowledge): number[] {
  return knowledge.shots.flatMap((shot, index) =>
    shot === 'hit' && !knowledge.sunkCells.has(index) ? [index] : []
  );
}
