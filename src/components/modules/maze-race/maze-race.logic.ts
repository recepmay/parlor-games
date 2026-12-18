import { type Player } from '@/libraries/utilities/two-player';

export type MazeSize = 'large' | 'medium' | 'small';

/** How many cells wide and high each size of maze is. */
export const MAZE_CELLS: Record<MazeSize, number> = { large: 16, medium: 12, small: 8 };

export type Direction = 'east' | 'north' | 'south' | 'west';

/** Each direction has a bit in a cell's opening mask, a step on the grid and an opposite. */
export const DIRECTIONS: Record<
  Direction,
  { bit: number; column: number; opposite: Direction; row: number }
> = {
  east: { bit: 2, column: 1, opposite: 'west', row: 0 },
  north: { bit: 1, column: 0, opposite: 'south', row: -1 },
  south: { bit: 4, column: 0, opposite: 'north', row: 1 },
  west: { bit: 8, column: -1, opposite: 'east', row: 0 },
};

const DIRECTION_NAMES = Object.keys(DIRECTIONS) as Direction[];

export interface Maze {
  columns: number;
  /** For each cell, the sum of the bits of the directions that have no wall. */
  openings: readonly number[];
  rows: number;
}

export interface RaceState {
  elapsedMs: number;
  /** The cell both players are racing to. */
  finishCell: number;
  /** How long each player took, once they have reached the exit. */
  finishTimesMs: Readonly<Record<Player, null | number>>;
  maze: Maze;
  positions: Readonly<Record<Player, number>>;
  startCells: Readonly<Record<Player, number>>;
  status: 'finished' | 'racing';
  winner: null | Player;
}

export type StepResult =
  { ok: false; reason: 'finished' | 'wall' } | { ok: true; state: RaceState };

export const cellIndex = (maze: Pick<Maze, 'columns'>, column: number, row: number) =>
  row * maze.columns + column;

export const isOpen = (maze: Maze, cell: number, direction: Direction) =>
  ((maze.openings[cell] ?? 0) & DIRECTIONS[direction].bit) !== 0;

/** The most often a maze growth jumps back to an older cell, which makes more short dead ends. */
const MAXIMUM_BRANCHING = 0.6;

/**
 * Carves a maze in which there is exactly one route between any two cells. Each maze picks its own
 * character: it grows by walking at random, and the more often it jumps back to an older cell
 * instead of carrying on, the more short branches and dead ends it has, so one maze can be a few
 * long winding corridors and the next a bushy tangle.
 * `random` returns a number from 0 up to but not including 1.
 */
export function generateMaze(columns: number, rows: number, random: () => number): Maze {
  const openings = Array<number>(columns * rows).fill(0);
  const visited = new Set<number>([Math.floor(random() * columns * rows)]);
  const trail = [...visited];
  const shape = { columns, rows };
  const branching = random() * MAXIMUM_BRANCHING;
  while (trail.length > 0) {
    const trailIndex =
      random() < branching ? Math.floor(random() * trail.length) : trail.length - 1;
    const cell = trail[trailIndex] as number;
    const options = DIRECTION_NAMES.flatMap((direction) => {
      const next = neighbourCell(shape, cell, direction);
      return next !== null && !visited.has(next) ? [{ direction, next }] : [];
    });
    if (options.length === 0) {
      trail.splice(trailIndex, 1);
      continue;
    }
    const choice = options[Math.floor(random() * options.length)] as {
      direction: Direction;
      next: number;
    };
    openings[cell] = (openings[cell] ?? 0) | DIRECTIONS[choice.direction].bit;
    openings[choice.next] =
      (openings[choice.next] ?? 0) | DIRECTIONS[DIRECTIONS[choice.direction].opposite].bit;
    visited.add(choice.next);
    trail.push(choice.next);
  }
  return { columns, openings, rows };
}

/** The cell next door in a direction, or null at the edge of the maze. This ignores walls. */
export function neighbourCell(
  maze: Pick<Maze, 'columns' | 'rows'>,
  cell: number,
  direction: Direction
): null | number {
  const column = (cell % maze.columns) + DIRECTIONS[direction].column;
  const row = Math.floor(cell / maze.columns) + DIRECTIONS[direction].row;
  if (column < 0 || column >= maze.columns || row < 0 || row >= maze.rows) return null;
  return row * maze.columns + column;
}

/** The fewest steps from one cell to another, or null if there is no route. */
export function shortestRoute(maze: Maze, from: number, to: number): null | number {
  const distances = new Map<number, number>([[from, 0]]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head] as number;
    if (cell === to) return distances.get(cell) ?? null;
    for (const direction of DIRECTION_NAMES) {
      const next = neighbourCell(maze, cell, direction);
      if (next !== null && isOpen(maze, cell, direction) && !distances.has(next)) {
        distances.set(next, (distances.get(cell) ?? 0) + 1);
        queue.push(next);
      }
    }
  }
  return null;
}

const FAIRNESS_ATTEMPTS = 400;

/** Moves the clock on while the race is running. */
export function advanceClock(state: RaceState, deltaMs: number): RaceState {
  if (state.status === 'finished' || deltaMs <= 0) return state;
  return { ...state, elapsedMs: state.elapsedMs + deltaMs };
}

/**
 * A new race. Player 1 starts in the bottom left corner, player 2 in the bottom right and the exit is
 * at the top in the middle. Of several mazes that are tried, the one with the most even routes is used.
 */
export function createRace(size: MazeSize, random: () => number): RaceState {
  const cells = MAZE_CELLS[size];
  const startCells = {
    1: cellIndex({ columns: cells }, 0, cells - 1),
    2: cellIndex({ columns: cells }, cells - 1, cells - 1),
  };
  const finishCell = cellIndex({ columns: cells }, Math.floor(cells / 2), 0);
  let best: null | { gap: number; maze: Maze } = null;
  for (let attempt = 0; attempt < FAIRNESS_ATTEMPTS && (best === null || best.gap > 1); attempt++) {
    const maze = generateMaze(cells, cells, random);
    const first = shortestRoute(maze, startCells[1], finishCell) ?? Infinity;
    const second = shortestRoute(maze, startCells[2], finishCell) ?? Infinity;
    const gap = Math.abs(first - second);
    if (best === null || gap < best.gap) best = { gap, maze };
  }
  return {
    elapsedMs: 0,
    finishCell,
    finishTimesMs: { 1: null, 2: null },
    maze: (best as { maze: Maze }).maze,
    positions: { ...startCells },
    startCells,
    status: 'racing',
    winner: null,
  };
}

/** Moves one player one cell, if there is no wall in the way. The state that was passed in is never changed. */
export function stepPlayer(state: RaceState, player: Player, direction: Direction): StepResult {
  if (state.status === 'finished') return { ok: false, reason: 'finished' };
  const from = state.positions[player];
  const to = neighbourCell(state.maze, from, direction);
  if (to === null || !isOpen(state.maze, from, direction)) return { ok: false, reason: 'wall' };
  const positions = { ...state.positions, [player]: to };
  if (to !== state.finishCell) return { ok: true, state: { ...state, positions } };
  return {
    ok: true,
    state: {
      ...state,
      finishTimesMs: { ...state.finishTimesMs, [player]: state.elapsedMs },
      positions,
      status: 'finished',
      winner: player,
    },
  };
}

export const routeLengthFor = (state: RaceState, player: Player) =>
  shortestRoute(state.maze, state.positions[player], state.finishCell);
