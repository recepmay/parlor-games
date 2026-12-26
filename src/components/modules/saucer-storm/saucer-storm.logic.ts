import type { Level } from '@/types/game';

import { clamp, type Rectangle, rectanglesOverlap } from '@/libraries/utilities/game/collision';

export const FIELD_WIDTH = 360;
export const FIELD_HEIGHT = 480;
export const SHIP = { height: 16, width: 30, y: 440 } as const;
export const SAUCER = { height: 18, width: 24 } as const;
export const CELL = { height: 30, width: 36 } as const;
export const STARTING_LIVES = 3;

const SHIP_SPEED = 230;
const BULLET_SPEED = 430;
const FIRE_COOLDOWN = 0.28;
const RAPID_FIRE_COOLDOWN = 0.09;

/** The most shots that may be in the air at once, so a long rapid-fire run stays cheap. */
const MAX_BULLETS = 30;

/** How long a power-up package lasts once it is caught, and how fast a package falls. */
export const POWER_SECONDS = 10;
const DROP_SPEED = 95;
export const DROP = { height: 14, width: 18 } as const;

/** The side shots of a multi shot are this far from the middle one, and a spread shot leans by this angle. */
const MULTI_OFFSET = 9;
const SPREAD_ANGLE = 0.32;

/** How long a blast is shown for, and how far it reaches in saucer cells on each side. */
export const EXPLOSION_SECONDS = 0.4;
const BLAST_REACH = 1;
const FORMATION_TOP = 50;
const SIDE_MARGIN = 12;
const DESCENT = 14;
const INVULNERABLE_SECONDS = 1.6;
const MAX_ENEMY_BULLETS = 3;
const ENEMY_BULLET_SIZE = { height: 10, width: 4 } as const;

/** Points for a kill, from the top row of the formation to the bottom one. */
const ROW_POINTS = [30, 20, 20, 10, 10];

export interface Bullet extends Point {
  /** An explosive shot takes the saucers around the one it hits along with it. */
  isExplosive: boolean;
  velocityX: number;
  velocityY: number;
}

export type Direction = -1 | 0 | 1;

/** A package that falls from a shot saucer. Catch it with the ship to get its power. */
export interface Drop extends Point {
  kind: PowerKind;
}

export interface Explosion extends Point {
  age: number;
}

/**
 * Rapid fire shoots much faster, multi fires three side by side, spread fires three that fan out,
 * and blast makes every shot explode.
 */
export type PowerKind = 'blast' | 'multi' | 'rapid' | 'spread';
export const POWER_KINDS: readonly PowerKind[] = ['rapid', 'multi', 'spread', 'blast'];

/**
 * How far into the game a power is first handed out, from 0 at the first wave to 1 at the last.
 * The simple ones come first and the strong ones only once the waves get hard.
 */
const UNLOCKS_AT: Record<PowerKind, number> = { blast: 0.9, multi: 0.3, rapid: 0, spread: 0.5 };

/** The share of the full drop chance on the first wave. It grows to the full chance by the last. */
const FIRST_WAVE_DROP_SHARE = 0.35;

export interface Play {
  alive: boolean[];
  /** The shots in the air. Without rapid fire the ship fires again only when they are gone. */
  bullets: Bullet[];
  cooldown: number;
  direction: -1 | 1;
  drops: Drop[];
  enemyBullets: Point[];
  enemyFireTimer: number;
  explosions: Explosion[];
  invulnerable: number;
  lives: number;
  offsetX: number;
  offsetY: number;
  /** Seconds left of every power-up the ship has caught. */
  powers: Record<PowerKind, number>;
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
  /** The chance that a shot saucer drops a power-up package. */
  dropChance: number;
  /** Seconds between enemy shots on the first wave. */
  fireInterval: number;
  rows: number;
  /** Sideways speed of the formation on the first wave, with every saucer alive. */
  speed: number;
  /** How many waves must be cleared to win. */
  waves: number;
}

/** The chance of a package from a shot saucer: low in the first wave, the full chance at the end. */
export function dropChanceFor(rules: Rules, wave: number): number {
  const progress = waveProgress(rules, wave);

  return rules.dropChance * (FIRST_WAVE_DROP_SHARE + (1 - FIRST_WAVE_DROP_SHARE) * progress);
}

/** The powers a package can hold in this wave. */
export function unlockedPowers(rules: Rules, wave: number): PowerKind[] {
  const progress = waveProgress(rules, wave);

  return POWER_KINDS.filter((kind) => progress >= UNLOCKS_AT[kind]);
}

function waveProgress(rules: Rules, wave: number): number {
  return rules.waves <= 1 ? 1 : Math.min(1, (wave - 1) / (rules.waves - 1));
}

export const RULES: Record<Level, Rules> = {
  easy: { columns: 6, dropChance: 0.22, fireInterval: 1.5, rows: 4, speed: 26, waves: 2 },
  hard: { columns: 9, dropChance: 0.14, fireInterval: 0.75, rows: 5, speed: 44, waves: 4 },
  medium: { columns: 8, dropChance: 0.18, fireInterval: 1.1, rows: 5, speed: 34, waves: 3 },
  veryEasy: { columns: 5, dropChance: 0.26, fireInterval: 2, rows: 3, speed: 20, waves: 1 },
  veryHard: { columns: 9, dropChance: 0.11, fireInterval: 0.6, rows: 5, speed: 52, waves: 5 },
};

export type Event =
  'explosion' | 'landed' | 'life-lost' | 'power-up' | 'saucer-hit' | 'wave-cleared';

export interface StepResult {
  events: Event[];
  play: Play;
}

export const saucerCount = (play: Play) => play.alive.filter(Boolean).length;

const columnOf = (index: number, rules: Rules) => index % rules.columns;
const rowOf = (index: number, rules: Rules) => Math.floor(index / rules.columns);

/** Sideways speed of the formation. It quickens as saucers fall and with every wave. */
export function formationSpeed(play: Play, rules: Rules): number {
  const total = rules.rows * rules.columns;
  const cleared = (total - saucerCount(play)) / total;

  return rules.speed * (1 + cleared * 1.6) * (1 + (play.wave - 1) * 0.18);
}

export function newWave(
  rules: Rules,
  wave: number,
  carried?: Pick<Play, 'lives' | 'powers' | 'score' | 'shipX'>
): Play {
  return {
    alive: Array.from({ length: rules.rows * rules.columns }, () => true),
    bullets: [],
    cooldown: 0,
    direction: 1,
    drops: [],
    enemyBullets: [],
    enemyFireTimer: rules.fireInterval,
    explosions: [],
    invulnerable: 0,
    lives: carried?.lives ?? STARTING_LIVES,
    offsetX: SIDE_MARGIN,
    offsetY: FORMATION_TOP,
    powers: carried?.powers ?? noPowers(),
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

/** Every power at zero seconds: none caught. */
export const noPowers = (): Record<PowerKind, number> => ({
  blast: 0,
  multi: 0,
  rapid: 0,
  spread: 0,
});

/**
 * Fires if the ship has reloaded, and has no shot in the air unless it has rapid fire. A volley is
 * one shot, or three side by side with multi, or three fanning out with spread, or nine with both.
 */
export function fire(play: Play): Play {
  const isRapid = play.powers.rapid > 0;
  const isBlocked = !isRapid && play.bullets.length > 0;
  if (isBlocked || play.cooldown > 0 || play.status !== 'playing') return play;
  if (play.bullets.length >= MAX_BULLETS) return play;

  const offsets = play.powers.multi > 0 ? [-MULTI_OFFSET, 0, MULTI_OFFSET] : [0];
  const angles = play.powers.spread > 0 ? [-SPREAD_ANGLE, 0, SPREAD_ANGLE] : [0];

  const volley = offsets.flatMap((offset) =>
    angles.map((angle): Bullet => ({
      isExplosive: play.powers.blast > 0,
      velocityX: Math.sin(angle) * BULLET_SPEED,
      velocityY: -Math.cos(angle) * BULLET_SPEED,
      x: play.shipX + offset,
      y: SHIP.y,
    }))
  );

  return {
    ...play,
    bullets: [...play.bullets, ...volley],
    cooldown: isRapid ? RAPID_FIRE_COOLDOWN : FIRE_COOLDOWN,
  };
}

/** The living saucer a point is inside, found by arithmetic on the grid instead of by scanning. */
export function saucerAt(play: Play, rules: Rules, point: Point): null | number {
  const column = Math.floor((point.x - play.offsetX) / CELL.width);
  const row = Math.floor((point.y - play.offsetY) / CELL.height);
  if (column < 0 || column >= rules.columns || row < 0 || row >= rules.rows) return null;
  const withinCellX = point.x - play.offsetX - column * CELL.width;
  const withinCellY = point.y - play.offsetY - row * CELL.height;
  if (withinCellX > SAUCER.width || withinCellY > SAUCER.height) return null;
  const index = row * rules.columns + column;

  return play.alive[index] ? index : null;
}

function saucerRectangle(play: Play, rules: Rules, index: number): Rectangle {
  return {
    height: SAUCER.height,
    width: SAUCER.width,
    x: play.offsetX + columnOf(index, rules) * CELL.width,
    y: play.offsetY + rowOf(index, rules) * CELL.height,
  };
}

export const pointsFor = (row: number) => ROW_POINTS[row] ?? 10;

/**
 * Moves the world on by `seconds`. `direction` is the sideways key being held, and
 * `random` (0 up to 1) picks which saucer shoots, so tests can choose.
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
    explosions: play.explosions
      .map((explosion) => ({ ...explosion, age: explosion.age + seconds }))
      .filter((explosion) => explosion.age < EXPLOSION_SECONDS),
    invulnerable: Math.max(0, play.invulnerable - seconds),
    powers: Object.fromEntries(
      POWER_KINDS.map((kind) => [kind, Math.max(0, play.powers[kind] - seconds)])
    ) as Record<PowerKind, number>,
  };
  play = moveFormation(play, rules, seconds);

  // The player's shots.
  const flying: Bullet[] = [];

  for (const shot of play.bullets) {
    const bullet = {
      ...shot,
      x: shot.x + shot.velocityX * seconds,
      y: shot.y + shot.velocityY * seconds,
    };

    const hit = saucerAt(play, rules, bullet);

    if (hit !== null) {
      play = defeat(play, rules, hit, bullet, random, events);
    } else if (bullet.y >= 0 && bullet.x >= 0 && bullet.x <= FIELD_WIDTH) {
      flying.push(bullet);
    }
  }

  play = { ...play, bullets: flying };

  // The packages fall, and the ship catches the ones that reach it.
  const ship = shipRectangle(play);
  const falling: Drop[] = [];
  const powers = { ...play.powers };

  for (const drop of play.drops) {
    const fallen = { ...drop, y: drop.y + DROP_SPEED * seconds };

    const caught = rectanglesOverlap(ship, {
      ...DROP,
      x: fallen.x - DROP.width / 2,
      y: fallen.y,
    });

    if (caught) {
      powers[drop.kind] = POWER_SECONDS;
      events.push('power-up');
    } else if (fallen.y < FIELD_HEIGHT) {
      falling.push(fallen);
    }
  }

  play = { ...play, drops: falling, powers };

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
          x: play.offsetX + column * CELL.width + SAUCER.width / 2,
          y: play.offsetY + row * CELL.height + SAUCER.height,
        },
      ];
    }
  }

  play = { ...play, enemyBullets, enemyFireTimer };

  // The ship is hit.
  if (play.invulnerable === 0) {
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

  // The saucers reach the ship.
  const lowest = Math.max(
    ...play.alive.flatMap((isAlive, index) =>
      isAlive ? [play.offsetY + rowOf(index, rules) * CELL.height + SAUCER.height] : []
    ),
    0
  );

  if (lowest >= SHIP.y) {
    play = { ...play, status: 'lost' };
    events.push('landed');
  }

  // The wave is cleared.
  if (play.status === 'playing' && saucerCount(play) === 0) {
    events.push('wave-cleared');
    play =
      play.wave >= rules.waves ? { ...play, status: 'won' } : newWave(rules, play.wave + 1, play);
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

/**
 * Takes an saucer out, and with an explosive shot the ones around it. Each may leave a package.
 * `random` decides whether it does, and which power it holds.
 */
function defeat(
  start: Play,
  rules: Rules,
  hit: number,
  bullet: Bullet,
  random: () => number,
  events: Event[]
): Play {
  const column = columnOf(hit, rules);
  const row = rowOf(hit, rules);

  const defeated = start.alive.flatMap((isAlive, index) => {
    const isNear =
      Math.abs(columnOf(index, rules) - column) <= BLAST_REACH &&
      Math.abs(rowOf(index, rules) - row) <= BLAST_REACH;

    return isAlive && (index === hit || (bullet.isExplosive && isNear)) ? [index] : [];
  });

  const alive = [...start.alive];
  const drops = [...start.drops];
  let score = start.score;

  for (const index of defeated) {
    alive[index] = false;
    score += pointsFor(rowOf(index, rules));

    if (random() < dropChanceFor(rules, start.wave)) {
      const kinds = unlockedPowers(rules, start.wave);
      const kind = kinds[Math.floor(random() * kinds.length)] as PowerKind;
      const place = saucerRectangle(start, rules, index);
      drops.push({ kind, x: place.x + place.width / 2, y: place.y + place.height });
    }
  }

  events.push('saucer-hit');

  if (!bullet.isExplosive) return { ...start, alive, drops, score };
  events.push('explosion');
  const place = saucerRectangle(start, rules, hit);
  const explosion = { age: 0, x: place.x + place.width / 2, y: place.y + place.height / 2 };

  return { ...start, alive, drops, explosions: [...start.explosions, explosion], score };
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
  const rightEdge = nextX + rightmost * CELL.width + SAUCER.width;

  if (play.direction === 1 && rightEdge > FIELD_WIDTH - SIDE_MARGIN) {
    const offsetX = FIELD_WIDTH - SIDE_MARGIN - SAUCER.width - rightmost * CELL.width;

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
