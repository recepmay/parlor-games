import type { Level } from '@/types/game';

export type CatKind = 'ambusher' | 'chaser' | 'shy' | 'wanderer';
export type CatMode = 'chase' | 'eaten' | 'frightened';
export type Cell = 'bell' | 'dot' | 'empty' | 'wall';
export type Direction = 'down' | 'left' | 'right' | 'up';

/** `#` wall, `.` dot, `o` bell, `P` where the mouse starts, a space is an empty corridor. */
export const MAZE = [
  '###################',
  '#...#...#.........#',
  '#.#.#.#.#.###.###.#',
  '#.#o..#.....#.....#',
  '#.###.#####.#####.#',
  '#...#.......#..o..#',
  '#.#.###.#.#.#.#.###',
  '#.#.#...# ..#.....#',
  '#.#.#.#.# ###.###.#',
  '#.#.#.#.   ...#...#',
  '#.#.#.###.#.#.#.###',
  '#...#.....#...#...#',
  '#.###.#.#.#.#####.#',
  '#o..#.#.#...#...#.#',
  '#.#.#.#.#.###.#.#.#',
  '#...#....P..#.#.#.#',
  '#.#.#.#####.#.#.#.#',
  '#.#.#.....#..o#.#.#',
  '#.#.#.#.#.#.#.#.#.#',
  '#.......#...#.....#',
  '###################',
] as const;

export const WIDTH = MAZE[0].length;
export const HEIGHT = MAZE.length;
export const STARTING_LIVES = 3;

export interface Cat extends Mover {
  kind: CatKind;
  mode: CatMode;
  /** Seconds before the cat leaves its start tile. */
  releaseIn: number;
}

export type Event = 'bell' | 'cat-eaten' | 'dot' | 'level-cleared' | 'life-lost';

export interface Mouse extends Mover {
  /** The turn the player asked for. It happens at the next junction that allows it. */
  want: Direction | null;
}

export interface Mover extends Tile {
  /** The way the mover is heading, or null when it stands still at a tile centre. */
  direction: Direction | null;
  /** How far it is from this tile to the next one, from 0 up to but not including 1. */
  progress: number;
}

export interface Play {
  cats: Cat[];
  cells: Cell[];
  /** Cats eaten with the current bell, for the doubling bonus. */
  chain: number;
  dotsLeft: number;
  frightenedFor: number;
  level: number;
  lives: number;
  mouse: Mouse;
  score: number;
  /** Seconds of pause after a reset, so the player can see where everyone is. */
  settle: number;
  status: 'lost' | 'playing' | 'won';
}

export interface Rules {
  catCount: number;
  catSpeed: number;
  frightenedSeconds: number;
  /** How many mazes must be cleared to win. */
  levels: number;
}

export interface StepResult {
  events: Event[];
  play: Play;
}

export interface Tile {
  column: number;
  row: number;
}

export const RULES: Record<Level, Rules> = {
  easy: { catCount: 2, catSpeed: 4, frightenedSeconds: 8, levels: 1 },
  hard: { catCount: 4, catSpeed: 5, frightenedSeconds: 4, levels: 2 },
  medium: { catCount: 3, catSpeed: 4.5, frightenedSeconds: 6, levels: 2 },
  veryEasy: { catCount: 1, catSpeed: 3.5, frightenedSeconds: 10, levels: 1 },
  veryHard: { catCount: 4, catSpeed: 5.2, frightenedSeconds: 3, levels: 2 },
};

const DIRECTIONS: readonly Direction[] = ['up', 'left', 'down', 'right'];

const OPPOSITE: Record<Direction, Direction> = {
  down: 'up',
  left: 'right',
  right: 'left',
  up: 'down',
};

const STEP: Record<Direction, Tile> = {
  down: { column: 0, row: 1 },
  left: { column: -1, row: 0 },
  right: { column: 1, row: 0 },
  up: { column: 0, row: -1 },
};

export const MOUSE_SPEED = 5.6;
const FRIGHTENED_SPEED = 2.8;
const EATEN_SPEED = 9;
const SPEED_GAIN_PER_LEVEL = 0.3;
const MAX_SLICE_SECONDS = 1 / 30;
const READY_SECONDS = 1.5;
const CAT_RELEASE_GAP = 3;
const EATEN_RELEASE_SECONDS = 1;
const CATCH_DISTANCE = 0.55;
const DOT_POINTS = 10;
const BELL_POINTS = 50;
const CAT_POINTS = 200;
const AMBUSH_DISTANCE = 4;
const SHY_DISTANCE = 6;
const WANDER_CHANCE = 0.25;
export const CAT_HOME: Tile = { column: 9, row: 9 };

const CAT_STARTS: Tile[] = [
  { column: 9, row: 9 },
  { column: 8, row: 9 },
  { column: 10, row: 9 },
  { column: 9, row: 7 },
];

const CAT_KINDS: CatKind[] = ['chaser', 'ambusher', 'wanderer', 'shy'];
const SHY_CORNER: Tile = { column: 1, row: 19 };

const indexOf = (column: number, row: number) => row * WIDTH + column;

/** Steps from every tile to the target by the shortest way, or -1 where it cannot be reached. */
export function distanceMap(cells: readonly Cell[], target: Tile): number[] {
  const distances = Array.from({ length: WIDTH * HEIGHT }, () => -1);
  if (!isOpen(cells, target.column, target.row)) return distances;
  distances[indexOf(target.column, target.row)] = 0;
  const queue: Tile[] = [target];

  for (let head = 0; head < queue.length; head++) {
    const tile = queue[head] as Tile;
    const here = distances[indexOf(tile.column, tile.row)] as number;

    for (const direction of DIRECTIONS) {
      const next = {
        column: tile.column + STEP[direction].column,
        row: tile.row + STEP[direction].row,
      };

      if (!isOpen(cells, next.column, next.row) || distances[indexOf(next.column, next.row)] !== -1)
        continue;
      distances[indexOf(next.column, next.row)] = here + 1;
      queue.push(next);
    }
  }

  return distances;
}

export function isOpen(cells: readonly Cell[], column: number, row: number): boolean {
  if (column < 0 || column >= WIDTH || row < 0 || row >= HEIGHT) return false;

  return cells[indexOf(column, row)] !== 'wall';
}

export function mouseStart(): Tile {
  const row = MAZE.findIndex((line) => line.includes('P'));

  return { column: (MAZE[row] as string).indexOf('P'), row };
}

/** The tile a mover is closest to. */
export function nearestTile(mover: Mover): Tile {
  if (!mover.direction || mover.progress < 0.5) return { column: mover.column, row: mover.row };

  return {
    column: mover.column + STEP[mover.direction].column,
    row: mover.row + STEP[mover.direction].row,
  };
}

/** Where a mover is on the board, in tiles, including the part of the way to the next tile. */
export function positionOf(mover: Mover): { x: number; y: number } {
  const step = mover.direction ? STEP[mover.direction] : { column: 0, row: 0 };

  return {
    x: mover.column + step.column * mover.progress,
    y: mover.row + step.row * mover.progress,
  };
}

function canMove(cells: readonly Cell[], from: Tile, direction: Direction): boolean {
  return isOpen(cells, from.column + STEP[direction].column, from.row + STEP[direction].row);
}

function mazeCells(): Cell[] {
  return MAZE.flatMap((line) =>
    [...line].map((symbol): Cell => {
      if (symbol === '#') return 'wall';
      if (symbol === '.') return 'dot';
      if (symbol === 'o') return 'bell';

      return 'empty';
    })
  );
}

const standing = (tile: Tile): Mover => ({ ...tile, direction: null, progress: 0 });

/**
 * Moves the world on by `seconds`, in slices short enough that nobody can jump over
 * anybody else. `random` (0 up to 1) only matters for frightened and wandering cats.
 */
export function advance(
  start: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  if (start.status !== 'playing') return { events: [], play: start };
  if (start.settle > 0)
    return { events: [], play: { ...start, settle: Math.max(0, start.settle - seconds) } };
  const events: Event[] = [];
  let play = start;
  let left = seconds;

  while (left > 1e-9 && play.status === 'playing' && play.settle === 0) {
    const length = Math.min(left, MAX_SLICE_SECONDS);
    const result = slice(play, length, rules, random);
    play = result.play;
    events.push(...result.events);
    left -= length;
  }

  return { events, play };
}

export function catSpeed(rules: Rules, level: number, mode: CatMode): number {
  if (mode === 'eaten') return EATEN_SPEED;
  if (mode === 'frightened') return FRIGHTENED_SPEED;

  return rules.catSpeed + (level - 1) * SPEED_GAIN_PER_LEVEL;
}

export function newLevel(
  rules: Rules,
  level: number,
  carried?: Pick<Play, 'lives' | 'score'>
): Play {
  const cells = mazeCells();

  return resetPositions(
    {
      cats: [],
      cells,
      chain: 0,
      dotsLeft: cells.filter((cell) => cell === 'dot' || cell === 'bell').length,
      frightenedFor: 0,
      level,
      lives: carried?.lives ?? STARTING_LIVES,
      mouse: { ...standing(mouseStart()), want: null },
      score: carried?.score ?? 0,
      settle: READY_SECONDS,
      status: 'playing',
    },
    rules
  );
}

/** The tile a cat is aiming for, which is what makes each cat behave differently. */
export function targetFor(play: Play, cat: Cat): Tile {
  if (cat.mode === 'eaten') return CAT_HOME;
  const mouseTile = nearestTile(play.mouse);

  if (cat.kind === 'ambusher' && play.mouse.direction) {
    const ahead = STEP[play.mouse.direction];

    for (let steps = AMBUSH_DISTANCE; steps > 0; steps--) {
      const candidate = {
        column: mouseTile.column + ahead.column * steps,
        row: mouseTile.row + ahead.row * steps,
      };

      if (isOpen(play.cells, candidate.column, candidate.row)) return candidate;
    }
  }

  if (cat.kind === 'shy') {
    const toMouse = distanceMap(play.cells, mouseTile)[indexOf(cat.column, cat.row)] as number;

    if (toMouse >= 0 && toMouse <= SHY_DISTANCE) return SHY_CORNER;
  }

  return mouseTile;
}

/** Asks Crumb Chase to turn. Turning back the way he came is allowed at any moment. */
export function turn(play: Play, direction: Direction): Play {
  const { mouse } = play;

  if (mouse.direction && direction === OPPOSITE[mouse.direction]) {
    return { ...play, mouse: { ...reversed(mouse), want: direction } };
  }

  return { ...play, mouse: { ...mouse, want: direction } };
}

function chooseCatDirection(play: Play, cat: Cat, random: () => number): Direction | null {
  const open = DIRECTIONS.filter((direction) => canMove(play.cells, cat, direction));

  const forward = open.filter(
    (direction) => direction !== (cat.direction && OPPOSITE[cat.direction])
  );

  const options = forward.length > 0 ? forward : open;
  if (options.length === 0) return null;

  const wandering =
    cat.mode === 'frightened' ||
    (cat.kind === 'wanderer' && cat.mode === 'chase' && random() < WANDER_CHANCE);

  if (wandering) return options[Math.floor(random() * options.length)] as Direction;

  const distances = distanceMap(play.cells, targetFor(play, cat));
  let best = options[0] as Direction;
  let bestDistance = Infinity;

  for (const direction of options) {
    const distance = distances[
      indexOf(cat.column + STEP[direction].column, cat.row + STEP[direction].row)
    ] as number;

    if (distance >= 0 && distance < bestDistance) {
      best = direction;
      bestDistance = distance;
    }
  }

  return best;
}

function chooseMouseDirection(cells: readonly Cell[], mouse: Mouse): Direction | null {
  if (mouse.want && canMove(cells, mouse, mouse.want)) return mouse.want;
  if (mouse.direction && canMove(cells, mouse, mouse.direction)) return mouse.direction;

  return null;
}

function resetPositions(play: Play, rules: Rules): Play {
  return {
    ...play,
    cats: startingCats(rules),
    chain: 0,
    frightenedFor: 0,
    mouse: { ...standing(mouseStart()), want: null },
    settle: READY_SECONDS,
  };
}

function reversed<T extends Mover>(mover: T): T {
  if (!mover.direction) return mover;
  const opposite = OPPOSITE[mover.direction];
  if (mover.progress === 0) return { ...mover, direction: opposite };

  const target = {
    column: mover.column + STEP[mover.direction].column,
    row: mover.row + STEP[mover.direction].row,
  };

  return { ...mover, ...target, direction: opposite, progress: 1 - mover.progress };
}

function slice(start: Play, seconds: number, rules: Rules, random: () => number): StepResult {
  const events: Event[] = [];
  let play = start;

  // Crumb Chase.
  const before = play.mouse;

  const moved = travel(play.cells, before, MOUSE_SPEED * seconds, (mover) =>
    chooseMouseDirection(play.cells, mover)
  );

  play = { ...play, mouse: moved };

  if (moved.column !== before.column || moved.row !== before.row) {
    const cellIndex = indexOf(moved.column, moved.row);
    const cell = play.cells[cellIndex];

    if (cell === 'dot' || cell === 'bell') {
      const cells = [...play.cells];
      cells[cellIndex] = 'empty';
      play = {
        ...play,
        cells,
        dotsLeft: play.dotsLeft - 1,
        score: play.score + (cell === 'dot' ? DOT_POINTS : BELL_POINTS),
      };
      events.push(cell === 'dot' ? 'dot' : 'bell');

      if (cell === 'bell') {
        play = {
          ...play,
          cats: play.cats.map((cat) =>
            cat.mode === 'chase' ? { ...reversed(cat), mode: 'frightened' as const } : cat
          ),
          chain: 0,
          frightenedFor: rules.frightenedSeconds,
        };
      }
    }
  }

  // The cats.
  const frightenedFor = Math.max(0, play.frightenedFor - seconds);
  const frightenedEnded = play.frightenedFor > 0 && frightenedFor === 0;

  const cats = play.cats.map((cat) => {
    if (frightenedEnded && cat.mode === 'frightened') cat = { ...cat, mode: 'chase' };
    if (cat.releaseIn > 0) return { ...cat, releaseIn: Math.max(0, cat.releaseIn - seconds) };

    const moving = travel(
      play.cells,
      cat,
      catSpeed(rules, play.level, cat.mode) * seconds,
      (mover) => chooseCatDirection(play, mover, random)
    );

    const home =
      moving.mode === 'eaten' && moving.column === CAT_HOME.column && moving.row === CAT_HOME.row;

    return home ? { ...moving, mode: 'chase' as const, releaseIn: EATEN_RELEASE_SECONDS } : moving;
  });

  play = { ...play, cats, frightenedFor };

  // The mouse meets a cat.
  const mousePosition = positionOf(play.mouse);
  let caught = false;
  let chain = play.chain;
  let score = play.score;

  const afterContact = play.cats.map((cat) => {
    const position = positionOf(cat);
    const distance = Math.hypot(position.x - mousePosition.x, position.y - mousePosition.y);
    if (distance >= CATCH_DISTANCE) return cat;

    if (cat.mode === 'frightened') {
      score += CAT_POINTS * 2 ** chain;
      chain++;
      events.push('cat-eaten');

      return { ...cat, mode: 'eaten' as const };
    }

    if (cat.mode === 'chase') caught = true;

    return cat;
  });

  play = { ...play, cats: afterContact, chain, score };

  if (caught) {
    const lives = play.lives - 1;
    events.push('life-lost');
    play =
      lives <= 0 ? { ...play, lives, status: 'lost' } : resetPositions({ ...play, lives }, rules);
  } else if (play.dotsLeft === 0) {
    events.push('level-cleared');
    play =
      play.level >= rules.levels
        ? { ...play, status: 'won' }
        : newLevel(rules, play.level + 1, play);
  }

  return { events, play };
}

function startingCats(rules: Rules): Cat[] {
  return CAT_STARTS.slice(0, rules.catCount).map((tile, index) => ({
    ...standing(tile),
    kind: CAT_KINDS[index] as CatKind,
    mode: 'chase' as const,
    releaseIn: index * CAT_RELEASE_GAP,
  }));
}

/**
 * Moves a mover along the corridors by `distance` tiles. At every tile centre `choose`
 * picks the heading, and null stops the mover there.
 */
function travel<T extends Mover>(
  cells: readonly Cell[],
  start: T,
  distance: number,
  choose: (mover: T) => Direction | null
): T {
  let mover = start;
  let remaining = distance;

  while (remaining > 1e-9) {
    if (mover.progress === 0) {
      const direction = choose(mover);
      mover = { ...mover, direction };
      if (!direction || !canMove(cells, mover, direction)) return { ...mover, direction: null };
    }

    const direction = mover.direction as Direction;
    const step = Math.min(remaining, 1 - mover.progress);
    const progress = mover.progress + step;
    remaining -= step;
    mover =
      progress >= 1 - 1e-9
        ? {
            ...mover,
            column: mover.column + STEP[direction].column,
            progress: 0,
            row: mover.row + STEP[direction].row,
          }
        : { ...mover, progress };
  }

  return mover;
}
