import type { Difficulty } from '@/types/game';

import {
  type Direction,
  DIRECTIONS,
  generateMaze,
  isOpen,
  type Maze,
  neighbourCell,
} from '@/components/modules/maze-race/maze-race.logic';

export interface Rules {
  cells: number;
  doors: number;
  gems: number;
  seconds: number;
  /** How many cells away the player can see, in a circle around them. */
  visionRadius: number;
}

export const RULES: Record<Difficulty, Rules> = {
  easy: { cells: 8, doors: 1, gems: 3, seconds: 120, visionRadius: 3 },
  hard: { cells: 12, doors: 3, gems: 5, seconds: 100, visionRadius: 2 },
  medium: { cells: 10, doors: 2, gems: 4, seconds: 110, visionRadius: 2 },
};

export const POINTS_PER_GEM = 100;
export const POINTS_PER_SECOND_LEFT = 5;
export const ESCAPE_POINTS = 300;

export interface EscapeState {
  difficulty: Difficulty;
  /** Cells with a locked door. Door number n is opened by key number n. */
  doors: readonly number[];
  /** Cells the player has been close enough to see. */
  explored: readonly boolean[];
  finishCell: number;
  /** Cells with a gem that has not been picked up. */
  gems: readonly number[];
  gemsCollected: number;
  /** The numbers of the keys being carried. */
  heldKeys: readonly number[];
  /** Cells with a key that has not been picked up. Key number n is at index n, or -1 once taken. */
  keys: readonly number[];
  lastEvent: MoveEvent;
  maze: Maze;
  millisecondsLeft: number;
  openedDoors: readonly number[];
  phase: Phase;
  position: number;
  startCell: number;
  steps: number;
}

/** What the last move did, so that the screen can tell the player. */
export type MoveEvent = 'door' | 'gem' | 'key' | 'locked' | 'none' | 'wall';

export type Phase = 'escaped' | 'playing' | 'timeUp';

/** Time passes. When it runs out the player is caught. */
export function advance(state: EscapeState, deltaMilliseconds: number): EscapeState {
  if (state.phase !== 'playing') return state;
  const millisecondsLeft = state.millisecondsLeft - deltaMilliseconds;
  return millisecondsLeft > 0
    ? { ...state, millisecondsLeft }
    : { ...state, millisecondsLeft: 0, phase: 'timeUp' };
}

/**
 * A new level. The doors sit on the only route to the exit. Each key is somewhere the player can
 * reach before its own door, so the level can always be finished.
 */
export function createEscape(difficulty: Difficulty, random: () => number): EscapeState {
  const rules = RULES[difficulty];
  const maze = generateMaze(rules.cells, rules.cells, random);
  const startCell = 0;
  const finishCell = maze.columns * maze.rows - 1;
  const route = routeCells(maze, startCell, finishCell);
  const routeSet = new Set(route);

  const doors = Array.from(
    { length: rules.doors },
    (_, index) => route[Math.round((route.length * (index + 1)) / (rules.doors + 1))] as number
  );
  const taken = new Set<number>([finishCell, startCell, ...doors]);

  const keys: number[] = [];
  for (let index = 0; index < doors.length; index++) {
    const behindDoors = new Set(doors.slice(index));
    const reachable = [...reachableCells(maze, startCell, behindDoors)].filter(
      (cell) => !taken.has(cell)
    );
    const offRoute = reachable.filter((cell) => !routeSet.has(cell));
    const key = pickFrom(offRoute.length > 0 ? offRoute : reachable, random);
    keys.push(key);
    taken.add(key);
  }

  const free = Array.from({ length: maze.columns * maze.rows }, (_, cell) => cell).filter(
    (cell) => !taken.has(cell)
  );
  const gems: number[] = [];
  for (let index = 0; index < rules.gems && free.length > 0; index++) {
    gems.push(free.splice(Math.floor(random() * free.length), 1)[0] as number);
  }

  const state: EscapeState = {
    difficulty,
    doors,
    explored: Array<boolean>(maze.columns * maze.rows).fill(false),
    finishCell,
    gems,
    gemsCollected: 0,
    heldKeys: [],
    keys,
    lastEvent: 'none',
    maze,
    millisecondsLeft: rules.seconds * 1000,
    openedDoors: [],
    phase: 'playing',
    position: startCell,
    startCell,
    steps: 0,
  };
  return explore(state);
}

/**
 * Whether the exit can be reached by picking up keys and opening doors, by trying every order of
 * moves. This is how the tests check that a level is fair.
 */
export function isSolvable(state: EscapeState): boolean {
  const { maze } = state;
  interface Search {
    cell: number;
    held: number;
    opened: number;
  }
  const seen = new Set<string>();
  const queue: Search[] = [{ cell: state.startCell, held: 0, opened: 0 }];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head] as Search;
    if (current.cell === state.finishCell) return true;
    for (const direction of Object.keys(DIRECTIONS) as Direction[]) {
      const next = neighbourCell(maze, current.cell, direction);
      if (next === null || !isOpen(maze, current.cell, direction)) continue;
      let { held, opened } = current;
      const door = state.doors.indexOf(next);
      if (door >= 0 && (opened & (1 << door)) === 0) {
        if ((held & (1 << door)) === 0) continue;
        held &= ~(1 << door);
        opened |= 1 << door;
      }
      const key = state.keys.indexOf(next);
      if (key >= 0) held |= 1 << key;
      const id = `${next}:${held}:${opened}`;
      if (!seen.has(id)) {
        seen.add(id);
        queue.push({ cell: next, held, opened });
      }
    }
  }
  return false;
}

/** Whether a cell is close enough to the player to be seen. */
export function isVisible(state: EscapeState, cell: number): boolean {
  const { columns } = state.maze;
  const horizontal = (cell % columns) - (state.position % columns);
  const vertical = Math.floor(cell / columns) - Math.floor(state.position / columns);
  const radius = RULES[state.difficulty].visionRadius + 0.5;
  return horizontal * horizontal + vertical * vertical <= radius * radius;
}

/** Tries to move one cell. Walls and locked doors stop the move. Keys and gems are picked up on arrival. */
export function move(state: EscapeState, direction: Direction): EscapeState {
  if (state.phase !== 'playing') return state;
  const next = neighbourCell(state.maze, state.position, direction);
  if (next === null || !isOpen(state.maze, state.position, direction))
    return { ...state, lastEvent: 'wall' };

  const doorNumber = state.doors.indexOf(next);
  const isClosedDoor = doorNumber >= 0 && !state.openedDoors.includes(doorNumber);
  if (isClosedDoor && !state.heldKeys.includes(doorNumber))
    return { ...state, lastEvent: 'locked' };

  let arrived: EscapeState = {
    ...state,
    lastEvent: 'none',
    position: next,
    steps: state.steps + 1,
  };
  if (isClosedDoor) {
    arrived = {
      ...arrived,
      heldKeys: state.heldKeys.filter((key) => key !== doorNumber),
      lastEvent: 'door',
      openedDoors: [...state.openedDoors, doorNumber],
    };
  }
  const keyNumber = state.keys.indexOf(next);
  if (keyNumber >= 0) {
    arrived = {
      ...arrived,
      heldKeys: [...arrived.heldKeys, keyNumber],
      keys: state.keys.map((cell, index) => (index === keyNumber ? -1 : cell)),
      lastEvent: 'key',
    };
  }
  if (state.gems.includes(next)) {
    arrived = {
      ...arrived,
      gems: state.gems.filter((cell) => cell !== next),
      gemsCollected: state.gemsCollected + 1,
      lastEvent: 'gem',
    };
  }
  if (next === state.finishCell) arrived = { ...arrived, phase: 'escaped' };
  return explore(arrived);
}

/** Cells that can be reached from a start cell without going through any of the blocked cells. */
export function reachableCells(
  maze: Maze,
  from: number,
  blocked: ReadonlySet<number>
): Set<number> {
  const seen = new Set<number>([from]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head] as number;
    for (const direction of Object.keys(DIRECTIONS) as Direction[]) {
      const next = neighbourCell(maze, cell, direction);
      if (next !== null && isOpen(maze, cell, direction) && !seen.has(next) && !blocked.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/** The cells on the one route between two cells of a perfect maze, from the first to the last. */
export function routeCells(maze: Maze, from: number, to: number): number[] {
  const parents = new Map<number, number>([[from, from]]);
  const queue = [from];
  for (let head = 0; head < queue.length && !parents.has(to); head++) {
    const cell = queue[head] as number;
    for (const direction of Object.keys(DIRECTIONS) as Direction[]) {
      const next = neighbourCell(maze, cell, direction);
      if (next !== null && isOpen(maze, cell, direction) && !parents.has(next)) {
        parents.set(next, cell);
        queue.push(next);
      }
    }
  }
  const route = [to];
  while (route[0] !== from) route.unshift(parents.get(route[0] as number) as number);
  return route;
}

/** Points for a finished level: a bonus for escaping, the gems and the time left over. */
export function scoreOf(state: EscapeState): number {
  const gemPoints = state.gemsCollected * POINTS_PER_GEM;
  if (state.phase !== 'escaped') return gemPoints;
  return (
    ESCAPE_POINTS + gemPoints + Math.ceil(state.millisecondsLeft / 1000) * POINTS_PER_SECOND_LEFT
  );
}

/** Marks everything the player can see now as explored. */
function explore(state: EscapeState): EscapeState {
  const explored = state.explored.map((seen, cell) => seen || isVisible(state, cell));
  return { ...state, explored };
}

function pickFrom<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)] as T;
}
