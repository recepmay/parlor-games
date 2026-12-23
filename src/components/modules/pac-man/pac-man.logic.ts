import type { Level } from '@/types/game';

export type Cell = 'dot' | 'empty' | 'pellet' | 'wall';
export type Direction = 'down' | 'left' | 'right' | 'up';
export type GhostKind = 'ambusher' | 'chaser' | 'shy' | 'wanderer';
export type GhostMode = 'chase' | 'eaten' | 'frightened';

/** `#` wall, `.` dot, `o` power pellet, `P` where Pac-Man starts, a space is an empty corridor. */
export const MAZE = [
  '###################',
  '#........#........#',
  '#o##.###.#.###.##o#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###   ###.####',
  '####.#       #.####',
  '####.# ## ## #.####',
  '####.  #   #  .####',
  '####.# ##### #.####',
  '####.#       #.####',
  '####.#########.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o.#.....P.....#.o#',
  '##.#.#.#####.#.#.##',
  '#....#...#...#....#',
  '#.######.#.######.#',
  '#.................#',
  '###################',
] as const;

export const WIDTH = MAZE[0].length;
export const HEIGHT = MAZE.length;
export const STARTING_LIVES = 3;

export type Event = 'dot' | 'ghost-eaten' | 'level-cleared' | 'life-lost' | 'pellet';

export interface Ghost extends Mover {
  kind: GhostKind;
  mode: GhostMode;
  /** Seconds before the ghost leaves its start tile. */
  releaseIn: number;
}

export interface Mover extends Tile {
  /** The way the mover is heading, or null when it stands still at a tile centre. */
  direction: Direction | null;
  /** How far it is from this tile to the next one, from 0 up to but not including 1. */
  progress: number;
}

export interface Pacman extends Mover {
  /** The turn the player asked for. It happens at the next junction that allows it. */
  want: Direction | null;
}

export interface Play {
  cells: Cell[];
  /** Ghosts eaten with the current power pellet, for the doubling bonus. */
  chain: number;
  dotsLeft: number;
  frightenedFor: number;
  ghosts: Ghost[];
  level: number;
  lives: number;
  pacman: Pacman;
  score: number;
  /** Seconds of pause after a reset, so the player can see where everyone is. */
  settle: number;
  status: 'lost' | 'playing' | 'won';
}

export interface Rules {
  frightenedSeconds: number;
  ghostCount: number;
  ghostSpeed: number;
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
  easy: { frightenedSeconds: 8, ghostCount: 2, ghostSpeed: 4, levels: 1 },
  hard: { frightenedSeconds: 4, ghostCount: 4, ghostSpeed: 5, levels: 2 },
  medium: { frightenedSeconds: 6, ghostCount: 3, ghostSpeed: 4.5, levels: 2 },
  veryEasy: { frightenedSeconds: 10, ghostCount: 1, ghostSpeed: 3.5, levels: 1 },
  veryHard: { frightenedSeconds: 3, ghostCount: 4, ghostSpeed: 5.2, levels: 2 },
};

export const DIRECTIONS: readonly Direction[] = ['up', 'left', 'down', 'right'];
export const OPPOSITE: Record<Direction, Direction> = {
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

export const PACMAN_SPEED = 5.6;
const FRIGHTENED_SPEED = 2.8;
const EATEN_SPEED = 9;
const SPEED_GAIN_PER_LEVEL = 0.3;
const MAX_SLICE_SECONDS = 1 / 30;
const READY_SECONDS = 1.5;
const GHOST_RELEASE_GAP = 3;
const EATEN_RELEASE_SECONDS = 1;
const CATCH_DISTANCE = 0.55;
const DOT_POINTS = 10;
const PELLET_POINTS = 50;
const GHOST_POINTS = 200;
const AMBUSH_DISTANCE = 4;
const SHY_DISTANCE = 6;
const WANDER_CHANCE = 0.25;
export const GHOST_HOME: Tile = { column: 9, row: 9 };
const GHOST_STARTS: Tile[] = [
  { column: 9, row: 9 },
  { column: 8, row: 9 },
  { column: 10, row: 9 },
  { column: 9, row: 7 },
];
const GHOST_KINDS: GhostKind[] = ['chaser', 'ambusher', 'wanderer', 'shy'];
const SHY_CORNER: Tile = { column: 1, row: 19 };

const indexOf = (column: number, row: number) => row * WIDTH + column;

export function canMove(cells: readonly Cell[], from: Tile, direction: Direction): boolean {
  return isOpen(cells, from.column + STEP[direction].column, from.row + STEP[direction].row);
}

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

/** The tile a mover is closest to. */
export function nearestTile(mover: Mover): Tile {
  if (!mover.direction || mover.progress < 0.5) return { column: mover.column, row: mover.row };
  return {
    column: mover.column + STEP[mover.direction].column,
    row: mover.row + STEP[mover.direction].row,
  };
}

export function pacmanStart(): Tile {
  const row = MAZE.findIndex((line) => line.includes('P'));
  return { column: (MAZE[row] as string).indexOf('P'), row };
}

/** Where a mover is on the board, in tiles, including the part of the way to the next tile. */
export function positionOf(mover: Mover): { x: number; y: number } {
  const step = mover.direction ? STEP[mover.direction] : { column: 0, row: 0 };
  return {
    x: mover.column + step.column * mover.progress,
    y: mover.row + step.row * mover.progress,
  };
}

function mazeCells(): Cell[] {
  return MAZE.flatMap((line) =>
    [...line].map((symbol): Cell => {
      if (symbol === '#') return 'wall';
      if (symbol === '.') return 'dot';
      if (symbol === 'o') return 'pellet';
      return 'empty';
    })
  );
}

const standing = (tile: Tile): Mover => ({ ...tile, direction: null, progress: 0 });

/**
 * Moves the world on by `seconds`, in slices short enough that nobody can jump over
 * anybody else. `random` (0 up to 1) only matters for frightened and wandering ghosts.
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

export function ghostSpeed(rules: Rules, level: number, mode: GhostMode): number {
  if (mode === 'eaten') return EATEN_SPEED;
  if (mode === 'frightened') return FRIGHTENED_SPEED;
  return rules.ghostSpeed + (level - 1) * SPEED_GAIN_PER_LEVEL;
}

export function newLevel(
  rules: Rules,
  level: number,
  carried?: Pick<Play, 'lives' | 'score'>
): Play {
  const cells = mazeCells();
  return resetPositions(
    {
      cells,
      chain: 0,
      dotsLeft: cells.filter((cell) => cell === 'dot' || cell === 'pellet').length,
      frightenedFor: 0,
      ghosts: [],
      level,
      lives: carried?.lives ?? STARTING_LIVES,
      pacman: { ...standing(pacmanStart()), want: null },
      score: carried?.score ?? 0,
      settle: READY_SECONDS,
      status: 'playing',
    },
    rules
  );
}

/** The tile a ghost is aiming for, which is what makes each ghost behave differently. */
export function targetFor(play: Play, ghost: Ghost): Tile {
  if (ghost.mode === 'eaten') return GHOST_HOME;
  const pacmanTile = nearestTile(play.pacman);
  if (ghost.kind === 'ambusher' && play.pacman.direction) {
    const ahead = STEP[play.pacman.direction];
    for (let steps = AMBUSH_DISTANCE; steps > 0; steps--) {
      const candidate = {
        column: pacmanTile.column + ahead.column * steps,
        row: pacmanTile.row + ahead.row * steps,
      };
      if (isOpen(play.cells, candidate.column, candidate.row)) return candidate;
    }
  }
  if (ghost.kind === 'shy') {
    const toPacman = distanceMap(play.cells, pacmanTile)[
      indexOf(ghost.column, ghost.row)
    ] as number;
    if (toPacman >= 0 && toPacman <= SHY_DISTANCE) return SHY_CORNER;
  }
  return pacmanTile;
}

/** Asks Pac-Man to turn. Turning back the way he came is allowed at any moment. */
export function turn(play: Play, direction: Direction): Play {
  const { pacman } = play;
  if (pacman.direction && direction === OPPOSITE[pacman.direction]) {
    return { ...play, pacman: { ...reversed(pacman), want: direction } };
  }
  return { ...play, pacman: { ...pacman, want: direction } };
}

function chooseGhostDirection(play: Play, ghost: Ghost, random: () => number): Direction | null {
  const open = DIRECTIONS.filter((direction) => canMove(play.cells, ghost, direction));
  const forward = open.filter(
    (direction) => direction !== (ghost.direction && OPPOSITE[ghost.direction])
  );
  const options = forward.length > 0 ? forward : open;
  if (options.length === 0) return null;
  const wandering =
    ghost.mode === 'frightened' ||
    (ghost.kind === 'wanderer' && ghost.mode === 'chase' && random() < WANDER_CHANCE);
  if (wandering) return options[Math.floor(random() * options.length)] as Direction;

  const distances = distanceMap(play.cells, targetFor(play, ghost));
  let best = options[0] as Direction;
  let bestDistance = Infinity;
  for (const direction of options) {
    const distance = distances[
      indexOf(ghost.column + STEP[direction].column, ghost.row + STEP[direction].row)
    ] as number;
    if (distance >= 0 && distance < bestDistance) {
      best = direction;
      bestDistance = distance;
    }
  }
  return best;
}

function choosePacmanDirection(cells: readonly Cell[], pacman: Pacman): Direction | null {
  if (pacman.want && canMove(cells, pacman, pacman.want)) return pacman.want;
  if (pacman.direction && canMove(cells, pacman, pacman.direction)) return pacman.direction;
  return null;
}

function resetPositions(play: Play, rules: Rules): Play {
  return {
    ...play,
    chain: 0,
    frightenedFor: 0,
    ghosts: startingGhosts(rules),
    pacman: { ...standing(pacmanStart()), want: null },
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

  // Pac-Man.
  const before = play.pacman;
  const moved = travel(play.cells, before, PACMAN_SPEED * seconds, (mover) =>
    choosePacmanDirection(play.cells, mover)
  );
  play = { ...play, pacman: moved };
  if (moved.column !== before.column || moved.row !== before.row) {
    const cellIndex = indexOf(moved.column, moved.row);
    const cell = play.cells[cellIndex];
    if (cell === 'dot' || cell === 'pellet') {
      const cells = [...play.cells];
      cells[cellIndex] = 'empty';
      play = {
        ...play,
        cells,
        dotsLeft: play.dotsLeft - 1,
        score: play.score + (cell === 'dot' ? DOT_POINTS : PELLET_POINTS),
      };
      events.push(cell === 'dot' ? 'dot' : 'pellet');
      if (cell === 'pellet') {
        play = {
          ...play,
          chain: 0,
          frightenedFor: rules.frightenedSeconds,
          ghosts: play.ghosts.map((ghost) =>
            ghost.mode === 'chase' ? { ...reversed(ghost), mode: 'frightened' as const } : ghost
          ),
        };
      }
    }
  }

  // The ghosts.
  const frightenedFor = Math.max(0, play.frightenedFor - seconds);
  const frightenedEnded = play.frightenedFor > 0 && frightenedFor === 0;
  const ghosts = play.ghosts.map((ghost) => {
    if (frightenedEnded && ghost.mode === 'frightened') ghost = { ...ghost, mode: 'chase' };
    if (ghost.releaseIn > 0) return { ...ghost, releaseIn: Math.max(0, ghost.releaseIn - seconds) };
    const moving = travel(
      play.cells,
      ghost,
      ghostSpeed(rules, play.level, ghost.mode) * seconds,
      (mover) => chooseGhostDirection(play, mover, random)
    );
    const home =
      moving.mode === 'eaten' &&
      moving.column === GHOST_HOME.column &&
      moving.row === GHOST_HOME.row;
    return home ? { ...moving, mode: 'chase' as const, releaseIn: EATEN_RELEASE_SECONDS } : moving;
  });
  play = { ...play, frightenedFor, ghosts };

  // Pac-Man meets a ghost.
  const pacmanPosition = positionOf(play.pacman);
  let caught = false;
  let chain = play.chain;
  let score = play.score;
  const afterContact = play.ghosts.map((ghost) => {
    const position = positionOf(ghost);
    const distance = Math.hypot(position.x - pacmanPosition.x, position.y - pacmanPosition.y);
    if (distance >= CATCH_DISTANCE) return ghost;
    if (ghost.mode === 'frightened') {
      score += GHOST_POINTS * 2 ** chain;
      chain++;
      events.push('ghost-eaten');
      return { ...ghost, mode: 'eaten' as const };
    }
    if (ghost.mode === 'chase') caught = true;
    return ghost;
  });
  play = { ...play, chain, ghosts: afterContact, score };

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

function startingGhosts(rules: Rules): Ghost[] {
  return GHOST_STARTS.slice(0, rules.ghostCount).map((tile, index) => ({
    ...standing(tile),
    kind: GHOST_KINDS[index] as GhostKind,
    mode: 'chase' as const,
    releaseIn: index * GHOST_RELEASE_GAP,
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
