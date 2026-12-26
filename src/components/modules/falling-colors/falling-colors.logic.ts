import type { Level } from '@/types/game';

import { drawIntegerFromSeed } from '@/libraries/utilities/game/seeded-random';

export const COLUMNS = 6;
export const ROWS = 12;
const MINIMUM_GROUP = 3;
export const CLEAR_SECONDS = 0.35;
export const SPAWN_COLUMN = 2;
const POINTS_PER_BLOCK = 10;
const BONUS_PER_EXTRA_BLOCK = 10;
export const BLOCKS_PER_LEVEL = 16;

const SOFT_DROP_FACTOR = 14;
const SLOWEST_INTERVAL_SECONDS = 0.12;
const SPEED_UP_PER_LEVEL = 0.9;

export type BlockColour = 'blue' | 'green' | 'purple' | 'red' | 'yellow';
export type Cell = BlockColour | null;
export type Grid = Cell[][];

/** Which way the second block of a pair lies from the first: above, to the right, below or to the left. */
export type Orientation = 0 | 1 | 2 | 3;

export interface Pair {
  /** The block the pair turns around. */
  anchor: BlockColour;
  column: number;
  orientation: Orientation;
  /** The row of the anchor. It can be above the field while a pair is entering. */
  row: number;
  satellite: BlockColour;
}

export type Phase = 'clearing' | 'falling';

export interface Play {
  chain: number;
  /** The blocks that are flashing before they are removed. */
  clearing: Position[];
  clearTimer: number;
  fallTimer: number;
  grid: Grid;
  level: number;
  next: readonly [BlockColour, BlockColour];
  pair: null | Pair;
  phase: Phase;
  removedBlocks: number;
  score: number;
  seed: number;
  status: Status;
}

export interface Position {
  column: number;
  row: number;
}

export interface Rules {
  colours: readonly BlockColour[];
  goal: number;
  /** Seconds a pair takes to fall one row on level 1. */
  startInterval: number;
}

export type Status = 'lost' | 'playing' | 'won';

export const RULES: Record<Level, Rules> = {
  easy: { colours: ['red', 'blue', 'green', 'yellow'], goal: 300, startInterval: 0.9 },
  hard: { colours: ['red', 'blue', 'green', 'yellow', 'purple'], goal: 1000, startInterval: 0.6 },
  medium: { colours: ['red', 'blue', 'green', 'yellow'], goal: 600, startInterval: 0.75 },
  veryEasy: { colours: ['red', 'blue', 'green'], goal: 150, startInterval: 1.1 },
  veryHard: {
    colours: ['red', 'blue', 'green', 'yellow', 'purple'],
    goal: 1500,
    startInterval: 0.48,
  },
};

const OFFSETS: Readonly<Record<Orientation, Position>> = {
  0: { column: 0, row: -1 },
  1: { column: 1, row: 0 },
  2: { column: 0, row: 1 },
  3: { column: -1, row: 0 },
};

/** Moves the game on by a short time. `isSoftDropping` makes the pair fall faster. */
export function advance(play: Play, seconds: number, rules: Rules, isSoftDropping: boolean): Play {
  if (play.status !== 'playing') return play;
  if (play.phase === 'clearing') return advanceClearing(play, seconds, rules);
  if (!play.pair) return play;

  const interval = fallInterval(rules, play.level);
  let current: Play = {
    ...play,
    fallTimer: play.fallTimer + seconds * (isSoftDropping ? SOFT_DROP_FACTOR : 1),
  };

  while (
    current.fallTimer >= interval &&
    current.phase === 'falling' &&
    current.status === 'playing'
  ) {
    const { pair } = current;
    if (!pair) break;
    current = { ...current, fallTimer: current.fallTimer - interval };
    const lowered: Pair = { ...pair, row: pair.row + 1 };
    current = fits(current.grid, lowered)
      ? { ...current, pair: lowered }
      : lockPair(current, rules);
  }

  return current;
}

/** Lets every block fall until it rests on the floor or on another block. */
export function applyGravity(grid: Grid): Grid {
  const settled = emptyGrid();

  for (let column = 0; column < COLUMNS; column++) {
    let landingRow = ROWS - 1;

    for (let row = ROWS - 1; row >= 0; row--) {
      const colour = grid[row]?.[column] ?? null;

      if (colour) {
        (settled[landingRow] as Cell[])[column] = colour;
        landingRow -= 1;
      }
    }
  }

  return settled;
}

/** The two cells a pair covers. */
export function cellsOfPair(pair: Pair): [Position, Position] {
  const offset = OFFSETS[pair.orientation];

  return [
    { column: pair.column, row: pair.row },
    { column: pair.column + offset.column, row: pair.row + offset.row },
  ];
}

export function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLUMNS }, () => null));
}

/** Seconds a pair takes to fall one row on a level. */
export function fallInterval(rules: Rules, level: number): number {
  return Math.max(
    SLOWEST_INTERVAL_SECONDS,
    rules.startInterval * SPEED_UP_PER_LEVEL ** (level - 1)
  );
}

/** Every group of the same colour that has at least the minimum number of connected blocks. */
export function findGroups(grid: Grid): Position[][] {
  const visited = new Set<string>();
  const groups: Position[][] = [];

  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const colour = grid[row]?.[column];
      if (!colour || visited.has(keyOf({ column, row }))) continue;
      const group = collectGroup(grid, { column, row }, colour, visited);
      if (group.length >= MINIMUM_GROUP) groups.push(group);
    }
  }

  return groups;
}

/** Drops the falling pair all the way down and locks it. */
export function hardDrop(play: Play, rules: Rules): Play {
  if (!canControl(play)) return play;
  let current = play;

  while (current.pair && current.phase === 'falling' && current.status === 'playing') {
    const lowered = { ...current.pair, row: current.pair.row + 1 };
    if (!fits(current.grid, lowered)) return lockPair(current, rules);
    current = { ...current, pair: lowered };
  }

  return current;
}

export function levelFor(removedBlocks: number): number {
  return 1 + Math.floor(removedBlocks / BLOCKS_PER_LEVEL);
}

/** Moves the falling pair one column, if both of its blocks have room. */
export function movePair(play: Play, direction: -1 | 1): Play {
  if (!canControl(play)) return play;
  const moved = { ...(play.pair as Pair), column: (play.pair as Pair).column + direction };

  return fits(play.grid, moved) ? { ...play, pair: moved } : play;
}

export function newPlay(seed: number, rules: Rules): Play {
  const first = drawPair(seed, rules);
  const second = drawPair(first.nextSeed, rules);

  return spawn(
    {
      chain: 0,
      clearing: [],
      clearTimer: 0,
      fallTimer: 0,
      grid: emptyGrid(),
      level: 1,
      next: first.pair,
      pair: null,
      phase: 'falling',
      removedBlocks: 0,
      score: 0,
      seed: second.nextSeed,
      status: 'playing',
    },
    second.pair
  );
}

/** The points for removing a number of groups at a place in a chain. Later links in a chain score more. */
export function pointsForClear(groups: readonly (readonly Position[])[], chain: number): number {
  const base = groups.reduce(
    (total, group) =>
      total +
      group.length * POINTS_PER_BLOCK +
      (group.length - MINIMUM_GROUP) * BONUS_PER_EXTRA_BLOCK,
    0
  );

  return base * 2 ** (chain - 1);
}

export function positionOfCell(grid: Grid, position: Position): Cell {
  return grid[position.row]?.[position.column] ?? null;
}

/** Turns the falling pair a quarter turn clockwise. When the turn is blocked it tries to slide away from the wall or block. */
export function rotatePair(play: Play): Play {
  if (!canControl(play)) return play;
  const pair = play.pair as Pair;
  const turned: Pair = { ...pair, orientation: ((pair.orientation + 1) % 4) as Orientation };
  if (fits(play.grid, turned)) return { ...play, pair: turned };
  const offset = OFFSETS[turned.orientation];

  const slid: Pair = {
    ...turned,
    column: turned.column - offset.column,
    row: turned.row - offset.row,
  };

  return fits(play.grid, slid) ? { ...play, pair: slid } : play;
}

function advanceClearing(play: Play, seconds: number, rules: Rules): Play {
  const clearTimer = play.clearTimer - seconds;
  if (clearTimer > 0) return { ...play, clearTimer };

  const grid = play.grid.map((row) => [...row]);
  for (const position of play.clearing) (grid[position.row] as Cell[])[position.column] = null;
  const removedBlocks = play.removedBlocks + play.clearing.length;

  const settled: Play = {
    ...play,
    clearing: [],
    clearTimer: 0,
    grid: applyGravity(grid),
    level: levelFor(removedBlocks),
    removedBlocks,
  };

  if (settled.score >= rules.goal) return { ...settled, status: 'won' };

  return beginResolving(settled, rules);
}

/** Starts the next removal if there is one, and otherwise brings in the next pair. */
function beginResolving(play: Play, rules: Rules): Play {
  const groups = findGroups(play.grid);
  if (groups.length === 0) return spawnFromQueue({ ...play, chain: 0, phase: 'falling' }, rules);
  const chain = play.chain + 1;

  return {
    ...play,
    chain,
    clearing: groups.flat(),
    clearTimer: CLEAR_SECONDS,
    phase: 'clearing',
    score: play.score + pointsForClear(groups, chain),
  };
}

function canControl(play: Play): boolean {
  return play.status === 'playing' && play.phase === 'falling' && play.pair !== null;
}

function collectGroup(
  grid: Grid,
  start: Position,
  colour: BlockColour,
  visited: Set<string>
): Position[] {
  const group: Position[] = [];
  const pending = [start];
  visited.add(keyOf(start));

  while (pending.length > 0) {
    const current = pending.pop() as Position;
    group.push(current);

    const neighbours = [
      { column: current.column + 1, row: current.row },
      { column: current.column - 1, row: current.row },
      { column: current.column, row: current.row + 1 },
      { column: current.column, row: current.row - 1 },
    ];

    for (const neighbour of neighbours) {
      if (visited.has(keyOf(neighbour)) || grid[neighbour.row]?.[neighbour.column] !== colour)
        continue;
      visited.add(keyOf(neighbour));
      pending.push(neighbour);
    }
  }

  return group;
}

function drawPair(
  seed: number,
  rules: Rules
): { nextSeed: number; pair: readonly [BlockColour, BlockColour] } {
  const first = drawIntegerFromSeed(seed, 0, rules.colours.length);
  const second = drawIntegerFromSeed(first.nextSeed, 0, rules.colours.length);

  return {
    nextSeed: second.nextSeed,
    pair: [rules.colours[first.value] ?? 'red', rules.colours[second.value] ?? 'red'],
  };
}

/** Whether both blocks of a pair are inside the walls and floor and not on a block. Cells above the field are free. */
function fits(grid: Grid, pair: Pair): boolean {
  return cellsOfPair(pair).every(
    (cell) =>
      cell.column >= 0 &&
      cell.column < COLUMNS &&
      cell.row < ROWS &&
      (cell.row < 0 || grid[cell.row]?.[cell.column] === null)
  );
}

function lockPair(play: Play, rules: Rules): Play {
  const pair = play.pair as Pair;
  const grid = play.grid.map((row) => [...row]);
  const [anchorCell, satelliteCell] = cellsOfPair(pair);
  // A block that comes to rest above the field means the stack has reached the top.
  if (anchorCell.row < 0 || satelliteCell.row < 0) return { ...play, pair: null, status: 'lost' };

  (grid[anchorCell.row] as Cell[])[anchorCell.column] = pair.anchor;
  (grid[satelliteCell.row] as Cell[])[satelliteCell.column] = pair.satellite;

  // Blocks of a pair that lies on its side can have one block hanging, so they settle first.
  return beginResolving(
    { ...play, chain: 0, fallTimer: 0, grid: applyGravity(grid), pair: null },
    rules
  );
}

/** Puts a pair at the top. When the cells for it are taken, the game is lost. */
function spawn(play: Play, colours: readonly [BlockColour, BlockColour]): Play {
  const pair: Pair = {
    anchor: colours[0],
    column: SPAWN_COLUMN,
    orientation: 0,
    row: 1,
    satellite: colours[1],
  };

  if (!fits(play.grid, pair)) return { ...play, pair: null, status: 'lost' };

  return { ...play, fallTimer: 0, pair };
}

function spawnFromQueue(play: Play, rules: Rules): Play {
  const drawn = drawPair(play.seed, rules);

  return spawn({ ...play, next: drawn.pair, seed: drawn.nextSeed }, play.next);
}

const keyOf = (position: Position): string => `${position.column},${position.row}`;
