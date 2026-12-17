import type { Difficulty } from '@/types/game';

import { clamp, type Rectangle, rectanglesOverlap } from '@/libraries/utilities/collision';

export const FIELD_WIDTH = 360;
export const FIELD_HEIGHT = 480;
export const SHIP = { height: 16, width: 30, y: 440 } as const;
export const INVADER = { height: 18, width: 24 } as const;
export const CELL = { height: 30, width: 36 } as const;
export const STARTING_LIVES = 3;

const SHIP_SPEED = 230;
const BULLET_SPEED = 430;
const FIRE_COOLDOWN = 0.28;
const FORMATION_TOP = 50;
const SIDE_MARGIN = 12;
const DESCENT = 14;
const INVULNERABLE_SECONDS = 1.6;
const MAX_ENEMY_BULLETS = 3;
const ENEMY_BULLET_SIZE = { height: 10, width: 4 } as const;
/** Points for a kill, from the top row of the formation to the bottom one. */
const ROW_POINTS = [30, 20, 20, 10, 10];

export type Direction = -1 | 0 | 1;

export interface Play {
  alive: boolean[];
  /** The shot in the air. The ship fires one at a time. */
  bullet: null | Point;
  cooldown: number;
  direction: -1 | 1;
  enemyBullets: Point[];
  enemyFireTimer: number;
  invulnerable: number;
  lives: number;
  offsetX: number;
  offsetY: number;
  score: number;
  shipX: number;
  status: 'lost' | 'playing' | 'won';
  wave: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Rules {
  columns: number;
  /** Seconds between enemy shots on the first wave. */
  fireInterval: number;
  rows: number;
  /** Sideways speed of the formation on the first wave, with every invader alive. */
  speed: number;
  /** How many waves must be cleared to win. */
  waves: number;
}

export const RULES: Record<Difficulty, Rules> = {
  easy: { columns: 6, fireInterval: 1.5, rows: 4, speed: 26, waves: 2 },
  hard: { columns: 9, fireInterval: 0.75, rows: 5, speed: 44, waves: 4 },
  medium: { columns: 8, fireInterval: 1.1, rows: 5, speed: 34, waves: 3 },
};

export type Event = 'invaded' | 'invader-hit' | 'life-lost' | 'wave-cleared';

export interface StepResult {
  events: Event[];
  play: Play;
}

export const invaderCount = (play: Play) => play.alive.filter(Boolean).length;

const columnOf = (index: number, rules: Rules) => index % rules.columns;
const rowOf = (index: number, rules: Rules) => Math.floor(index / rules.columns);

/** Sideways speed of the formation. It quickens as invaders fall and with every wave. */
export function formationSpeed(play: Play, rules: Rules): number {
  const total = rules.rows * rules.columns;
  const cleared = (total - invaderCount(play)) / total;
  return rules.speed * (1 + cleared * 1.6) * (1 + (play.wave - 1) * 0.18);
}

export function newWave(
  rules: Rules,
  wave: number,
  carried?: Pick<Play, 'lives' | 'score' | 'shipX'>
): Play {
  return {
    alive: Array.from({ length: rules.rows * rules.columns }, () => true),
    bullet: null,
    cooldown: 0,
    direction: 1,
    enemyBullets: [],
    enemyFireTimer: rules.fireInterval,
    invulnerable: 0,
    lives: carried?.lives ?? STARTING_LIVES,
    offsetX: SIDE_MARGIN,
    offsetY: FORMATION_TOP,
    score: carried?.score ?? 0,
    shipX: carried?.shipX ?? FIELD_WIDTH / 2,
    status: 'playing',
    wave,
  };
}

export const moveShipTo = (play: Play, x: number): Play => ({
  ...play,
  shipX: clamp(x, SHIP.width / 2, FIELD_WIDTH - SHIP.width / 2),
});

/** Fires if the ship has no shot in the air and has reloaded. */
export function fire(play: Play): Play {
  if (play.bullet || play.cooldown > 0 || play.status !== 'playing') return play;
  return { ...play, bullet: { x: play.shipX, y: SHIP.y }, cooldown: FIRE_COOLDOWN };
}

/** The living invader a point is inside, found by arithmetic on the grid instead of by scanning. */
export function invaderAt(play: Play, rules: Rules, point: Point): null | number {
  const column = Math.floor((point.x - play.offsetX) / CELL.width);
  const row = Math.floor((point.y - play.offsetY) / CELL.height);
  if (column < 0 || column >= rules.columns || row < 0 || row >= rules.rows) return null;
  const withinCellX = point.x - play.offsetX - column * CELL.width;
  const withinCellY = point.y - play.offsetY - row * CELL.height;
  if (withinCellX > INVADER.width || withinCellY > INVADER.height) return null;
  const index = row * rules.columns + column;
  return play.alive[index] ? index : null;
}

export function invaderRectangle(play: Play, rules: Rules, index: number): Rectangle {
  return {
    height: INVADER.height,
    width: INVADER.width,
    x: play.offsetX + columnOf(index, rules) * CELL.width,
    y: play.offsetY + rowOf(index, rules) * CELL.height,
  };
}

export const pointsFor = (row: number) => ROW_POINTS[row] ?? 10;

/**
 * Moves the world on by `seconds`. `direction` is the sideways key being held, and
 * `random` (0 up to 1) picks which invader shoots, so tests can choose.
 */
export function advance(
  start: Play,
  seconds: number,
  rules: Rules,
  direction: Direction,
  random: () => number = Math.random
): StepResult {
  if (start.status !== 'playing') return { events: [], play: start };
  const events: Event[] = [];
  let play = moveShipTo(start, start.shipX + direction * SHIP_SPEED * seconds);
  play = {
    ...play,
    cooldown: Math.max(0, play.cooldown - seconds),
    invulnerable: Math.max(0, play.invulnerable - seconds),
  };
  play = moveFormation(play, rules, seconds);

  // The player's shot.
  if (play.bullet) {
    const bullet = { x: play.bullet.x, y: play.bullet.y - BULLET_SPEED * seconds };
    const hit = invaderAt(play, rules, bullet);
    if (hit !== null) {
      const alive = [...play.alive];
      alive[hit] = false;
      play = { ...play, alive, bullet: null, score: play.score + pointsFor(rowOf(hit, rules)) };
      events.push('invader-hit');
    } else {
      play = { ...play, bullet: bullet.y < 0 ? null : bullet };
    }
  }

  // Enemy fire.
  let enemyFireTimer = play.enemyFireTimer - seconds;
  let enemyBullets = play.enemyBullets
    .map((bullet) => ({ x: bullet.x, y: bullet.y + (150 + play.wave * 12) * seconds }))
    .filter((bullet) => bullet.y < FIELD_HEIGHT);
  const columns = aliveColumns(play, rules);
  if (enemyFireTimer <= 0 && columns.length > 0) {
    enemyFireTimer += rules.fireInterval / (1 + (play.wave - 1) * 0.2);
    if (enemyBullets.length < MAX_ENEMY_BULLETS) {
      const column = columns[Math.floor(random() * columns.length)] as number;
      const row = lowestRowIn(play, rules, column);
      enemyBullets = [
        ...enemyBullets,
        {
          x: play.offsetX + column * CELL.width + INVADER.width / 2,
          y: play.offsetY + row * CELL.height + INVADER.height,
        },
      ];
    }
  }
  play = { ...play, enemyBullets, enemyFireTimer };

  // The ship is hit.
  if (play.invulnerable === 0) {
    const ship = shipRectangle(play);
    const struck = play.enemyBullets.some((bullet) =>
      rectanglesOverlap(ship, { ...ENEMY_BULLET_SIZE, x: bullet.x - 2, y: bullet.y })
    );
    if (struck) {
      const lives = play.lives - 1;
      play = {
        ...play,
        enemyBullets: [],
        invulnerable: INVULNERABLE_SECONDS,
        lives,
        status: lives <= 0 ? 'lost' : 'playing',
      };
      events.push('life-lost');
    }
  }

  // The invaders reach the ship.
  const lowest = Math.max(
    ...play.alive.flatMap((isAlive, index) =>
      isAlive ? [play.offsetY + rowOf(index, rules) * CELL.height + INVADER.height] : []
    ),
    0
  );
  if (lowest >= SHIP.y) {
    play = { ...play, status: 'lost' };
    events.push('invaded');
  }

  // The wave is cleared.
  if (play.status === 'playing' && invaderCount(play) === 0) {
    events.push('wave-cleared');
    play =
      play.wave >= rules.waves
        ? { ...play, status: 'won' }
        : { ...newWave(rules, play.wave + 1, play), bullet: null };
  }
  return { events, play };
}

function aliveColumns(play: Play, rules: Rules): number[] {
  return Array.from({ length: rules.columns }, (_, column) => column).filter((column) =>
    Array.from({ length: rules.rows }, (_, row) => row).some(
      (row) => play.alive[row * rules.columns + column]
    )
  );
}

function lowestRowIn(play: Play, rules: Rules, column: number): number {
  for (let row = rules.rows - 1; row >= 0; row--) {
    if (play.alive[row * rules.columns + column]) return row;
  }
  return -1;
}

/** Moves the formation one step and turns it round, dropping a row, at the edges. */
function moveFormation(play: Play, rules: Rules, seconds: number): Play {
  const columns = aliveColumns(play, rules);
  if (columns.length === 0) return play;
  const leftmost = Math.min(...columns);
  const rightmost = Math.max(...columns);
  const nextX = play.offsetX + play.direction * formationSpeed(play, rules) * seconds;
  const leftEdge = nextX + leftmost * CELL.width;
  const rightEdge = nextX + rightmost * CELL.width + INVADER.width;

  if (play.direction === 1 && rightEdge > FIELD_WIDTH - SIDE_MARGIN) {
    const offsetX = FIELD_WIDTH - SIDE_MARGIN - INVADER.width - rightmost * CELL.width;
    return { ...play, direction: -1, offsetX, offsetY: play.offsetY + DESCENT };
  }
  if (play.direction === -1 && leftEdge < SIDE_MARGIN) {
    const offsetX = SIDE_MARGIN - leftmost * CELL.width;
    return { ...play, direction: 1, offsetX, offsetY: play.offsetY + DESCENT };
  }
  return { ...play, offsetX: nextX };
}

function shipRectangle(play: Play): Rectangle {
  return { height: SHIP.height, width: SHIP.width, x: play.shipX - SHIP.width / 2, y: SHIP.y };
}
