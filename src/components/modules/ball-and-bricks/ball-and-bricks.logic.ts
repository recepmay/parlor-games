import type { Level } from '@/types/game';

/** The field is 160 × 120 units. The canvas scales it to whatever size is on screen. */
export const FIELD_WIDTH = 160;
export const FIELD_HEIGHT = 120;
export const PADDLE_HEIGHT = 3;
export const PADDLE_Y = FIELD_HEIGHT - 8;
export const BALL_RADIUS = 2;
export const PADDLE_SPEED = 130;
export const LEVEL_COUNT = 3;
export const STARTING_LIVES = 3;

export const BRICK_COLUMNS = 10;
const BRICK_MARGIN = 5;
const BRICK_GAP = 1.5;
const BRICK_TOP = 14;
export const BRICK_HEIGHT = 5;

export const BRICK_WIDTH =
  (FIELD_WIDTH - BRICK_MARGIN * 2 - BRICK_GAP * (BRICK_COLUMNS - 1)) / BRICK_COLUMNS;

/** The steepest angle the ball can leave the paddle at, measured from the horizontal. */
const MAX_BOUNCE_ANGLE = (Math.PI / 180) * 62;

/** The ball is moved in slices no longer than this many seconds, so it cannot skip through a brick. */
const MAX_SLICE_SECONDS = 1 / 120;

/** How long a timed ball power lasts, and how fast a package falls, in seconds and units per second. */
export const POWER_SECONDS = 10;
const DROP_SPEED = 38;
export const DROP = { height: 6, width: 9 } as const;

/** The most balls in play at once, so repeated multi balls stay readable. */
export const MAX_BALLS = 9;

/** A multi ball sends the new balls off at this angle (radians) either side of the old one. */
const SPLIT_ANGLE = 0.45;

/** A big ball is this many times wider. */
const BIG_BALL_SCALE = 1.9;
export const EXPLOSION_SECONDS = 0.4;

/** An explosive ball takes the bricks this many columns and rows around the one it hits. */
const BLAST_REACH = 1;

/**
 * Multi splits every ball into three, at once. Fire passes through bricks, big is a wider ball and
 * blast takes the bricks around the one it hits.
 */
export type PowerKind = 'big' | 'blast' | 'fire' | 'multi';
export const POWER_KINDS: readonly PowerKind[] = ['multi', 'fire', 'big', 'blast'];

/** The powers that run for a while. Multi happens once, when its package is caught. */
/** How far into the game a power is first handed out, from 0 at level 1 to 1 at the last level. */
const UNLOCKS_AT: Record<PowerKind, number> = { big: 0, blast: 1, fire: 1, multi: 0.5 };

/** The share of the full drop chance on level 1. It grows to the full chance by the last level. */
const FIRST_LEVEL_DROP_SHARE = 0.4;

/** The chance of a package from a broken brick: low on level 1, the full chance on the last. */
export function dropChanceFor(baseChance: number, level: number): number {
  return (
    baseChance * (FIRST_LEVEL_DROP_SHARE + (1 - FIRST_LEVEL_DROP_SHARE) * levelProgress(level))
  );
}

/** The powers a package can hold on this level: the gentle ones first, the strong ones later. */
export function unlockedPowers(level: number): PowerKind[] {
  return POWER_KINDS.filter((kind) => levelProgress(level) >= UNLOCKS_AT[kind]);
}

function levelProgress(level: number): number {
  return Math.min(1, (level - 1) / (LEVEL_COUNT - 1));
}

export const TIMED_POWERS: readonly PowerKind[] = ['fire', 'big', 'blast'];

export interface Ball {
  vx: number;
  vy: number;
  x: number;
  y: number;
}

export interface Brick {
  alive: boolean;
  column: number;
  row: number;
  x: number;
  y: number;
}

export interface Drop {
  kind: PowerKind;
  x: number;
  y: number;
}

export interface Explosion {
  age: number;
  x: number;
  y: number;
}

export interface Rules {
  /** The chance that a broken brick drops a power-up package. */
  dropChance: number;
  /** Paddle width in units. */
  paddleWidth: number;
  /** Ball speed on level 1, in units per second. */
  speed: number;
}

export const RULES: Record<Level, Rules> = {
  easy: { dropChance: 0.14, paddleWidth: 34, speed: 70 },
  hard: { dropChance: 0.08, paddleWidth: 22, speed: 95 },
  medium: { dropChance: 0.1, paddleWidth: 28, speed: 82 },
  veryEasy: { dropChance: 0.18, paddleWidth: 40, speed: 60 },
  veryHard: { dropChance: 0.07, paddleWidth: 18, speed: 108 },
};

export type Event = 'brick' | 'explosion' | 'floor' | 'none' | 'paddle' | 'power-up' | 'wall';

export interface Play {
  /** Every ball in play. A life is lost only when the last one falls. */
  balls: Ball[];
  bricks: Brick[];
  drops: Drop[];
  explosions: Explosion[];
  /** Paddle centre. */
  paddleX: number;
  /** Seconds left of each timed power. */
  powers: Record<PowerKind, number>;
  score: number;
  /** True while the ball rides on the paddle waiting for a launch. */
  waiting: boolean;
}

/**
 * Move the balls by `seconds`, in small slices. Returns the new play state and what happened.
 * `floor` means the last ball was lost; the caller decides about lives. Each broken brick leaves a
 * package with chance `dropChance`, and `random` decides that and which power it holds.
 */
export function advance(
  play: Play,
  seconds: number,
  paddleWidth: number,
  level: number,
  dropChance = 0,
  random: () => number = Math.random
): { events: Event[]; play: Play } {
  if (play.waiting) return { events: [], play: { ...play, balls: [restingBall(play.paddleX)] } };
  const events: Event[] = [];
  let current: Play = {
    ...play,
    explosions: play.explosions
      .map((explosion) => ({ ...explosion, age: explosion.age + seconds }))
      .filter((explosion) => explosion.age < EXPLOSION_SECONDS),
    powers: Object.fromEntries(
      POWER_KINDS.map((kind) => [kind, Math.max(0, play.powers[kind] - seconds)])
    ) as Record<PowerKind, number>,
  };
  current = dropPackages(current, seconds, paddleWidth, events);
  let remaining = seconds;

  while (remaining > 0) {
    const slice = Math.min(remaining, MAX_SLICE_SECONDS);
    remaining -= slice;
    const result = sliceStep(current, slice, paddleWidth, level, dropChance, random);
    current = result.play;
    events.push(...result.events);
    if (result.events.includes('floor')) break;
  }

  return { events, play: current };
}

/** The radius of a ball, which a big ball makes wider. */
export function ballRadius(play: Play): number {
  return play.powers.big > 0 ? BALL_RADIUS * BIG_BALL_SCALE : BALL_RADIUS;
}

/** No powers running. */
export const noPowers = (): Record<PowerKind, number> => ({ big: 0, blast: 0, fire: 0, multi: 0 });

export function ballSpeed(rules: Rules, level: number): number {
  return rules.speed * (1 + 0.12 * (level - 1));
}

export function brickCount(level: number): number {
  return rowsFor(level) * BRICK_COLUMNS;
}

/** Which axis a circle at (x, y) hit a brick on, or null if it missed. */
export function brickHit(ball: Ball, brick: Brick, radius: number = BALL_RADIUS): 'x' | 'y' | null {
  const nearestX = Math.min(Math.max(ball.x, brick.x), brick.x + BRICK_WIDTH);
  const nearestY = Math.min(Math.max(ball.y, brick.y), brick.y + BRICK_HEIGHT);
  const offsetX = ball.x - nearestX;
  const offsetY = ball.y - nearestY;
  if (offsetX * offsetX + offsetY * offsetY > radius * radius) return null;

  // The ball centre is inside the brick, or exactly on a face: use the shallower overlap.
  if (offsetX === 0 && offsetY === 0) {
    const overlapX = Math.min(ball.x - brick.x, brick.x + BRICK_WIDTH - ball.x);
    const overlapY = Math.min(ball.y - brick.y, brick.y + BRICK_HEIGHT - ball.y);

    return overlapX < overlapY ? 'x' : 'y';
  }

  return Math.abs(offsetX) > Math.abs(offsetY) ? 'x' : 'y';
}

/** Points for a brick: the higher rows are worth more. */
export function brickPoints(row: number, rows: number): number {
  return 10 + (rows - 1 - row) * 5;
}

export function clampPaddle(centre: number, paddleWidth: number): number {
  return Math.min(Math.max(centre, paddleWidth / 2), FIELD_WIDTH - paddleWidth / 2);
}

export function createBricks(level: number): Brick[] {
  const rows = rowsFor(level);
  const bricks: Brick[] = [];

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < BRICK_COLUMNS; column++) {
      bricks.push({
        alive: true,
        column,
        row,
        x: BRICK_MARGIN + column * (BRICK_WIDTH + BRICK_GAP),
        y: BRICK_TOP + row * (BRICK_HEIGHT + BRICK_GAP),
      });
    }
  }

  return bricks;
}

/** Put the ball into play, angled a little off vertical so it does not go straight up and down. */
export function launch(play: Play, speed: number, sideways = 0.3): Play {
  if (!play.waiting) return play;

  return {
    ...play,
    balls: play.balls.map((ball) => ({
      ...ball,
      vx: speed * Math.sin(sideways),
      vy: -speed * Math.cos(sideways),
    })),
    waiting: false,
  };
}

export function levelCleared(play: Play): boolean {
  return play.bricks.every((brick) => !brick.alive);
}

/** Start a level: a full wall, the paddle in the middle and the ball resting on it. */
export function newLevel(level: number, score: number): Play {
  return {
    balls: [restingBall(FIELD_WIDTH / 2)],
    bricks: createBricks(level),
    drops: [],
    explosions: [],
    paddleX: FIELD_WIDTH / 2,
    powers: noPowers(),
    score,
    waiting: true,
  };
}

/** After a lost ball: one ball on the paddle again, and no packages or powers left over. */
export function serveAgain(play: Play): Play {
  return {
    ...play,
    balls: [restingBall(play.paddleX)],
    drops: [],
    explosions: [],
    powers: noPowers(),
    waiting: true,
  };
}

/** The indexes of the bricks around the one at `index`, itself included, that are still there. */
function blastArea(bricks: Brick[], index: number): number[] {
  const row = Math.floor(index / BRICK_COLUMNS);
  const column = index % BRICK_COLUMNS;

  return bricks.flatMap((brick, other) => {
    const isNear =
      Math.abs(Math.floor(other / BRICK_COLUMNS) - row) <= BLAST_REACH &&
      Math.abs((other % BRICK_COLUMNS) - column) <= BLAST_REACH;

    return brick.alive && isNear ? [other] : [];
  });
}

/** Packages fall, and the paddle catches the ones that reach it. */
function dropPackages(play: Play, seconds: number, paddleWidth: number, events: Event[]): Play {
  const paddleLeft = play.paddleX - paddleWidth / 2;
  const falling: Drop[] = [];
  let balls = play.balls;
  const powers = { ...play.powers };

  for (const drop of play.drops) {
    const fallen = { ...drop, y: drop.y + DROP_SPEED * seconds };

    const isCaught =
      fallen.y + DROP.height >= PADDLE_Y &&
      fallen.y <= PADDLE_Y + PADDLE_HEIGHT &&
      fallen.x + DROP.width / 2 >= paddleLeft &&
      fallen.x - DROP.width / 2 <= paddleLeft + paddleWidth;

    if (isCaught) {
      events.push('power-up');
      if (drop.kind === 'multi') balls = splitBalls(balls);
      else powers[drop.kind] = POWER_SECONDS;
    } else if (fallen.y < FIELD_HEIGHT) {
      falling.push(fallen);
    }
  }

  return { ...play, balls, drops: falling, powers };
}

/** Moves one ball a slice: walls, paddle. Bricks are handled by the caller, which owns them. */
function moveBall(
  ball: Ball,
  seconds: number,
  play: Play,
  paddleWidth: number,
  events: Event[]
): Ball {
  const radius = ballRadius(play);
  let { vx, vy, x, y } = ball;
  const speed = Math.hypot(vx, vy);
  x += vx * seconds;
  y += vy * seconds;

  if (x - radius < 0) {
    x = radius;
    vx = Math.abs(vx);
    events.push('wall');
  } else if (x + radius > FIELD_WIDTH) {
    x = FIELD_WIDTH - radius;
    vx = -Math.abs(vx);
    events.push('wall');
  }

  if (y - radius < 0) {
    y = radius;
    vy = Math.abs(vy);
    events.push('wall');
  }

  // Paddle: only from above, so a ball that slips past it cannot be rescued from below.
  const paddleLeft = play.paddleX - paddleWidth / 2;

  if (
    vy > 0 &&
    y + radius >= PADDLE_Y &&
    y - radius <= PADDLE_Y + PADDLE_HEIGHT &&
    x >= paddleLeft - radius &&
    x <= paddleLeft + paddleWidth + radius
  ) {
    const offset = Math.min(Math.max((x - play.paddleX) / (paddleWidth / 2), -1), 1);
    const angle = offset * MAX_BOUNCE_ANGLE;
    vx = Math.sin(angle) * speed;
    vy = -Math.cos(angle) * speed;
    y = PADDLE_Y - radius;
    events.push('paddle');
  }

  return { vx, vy, x, y };
}

/** The ball resting on the paddle, which follows the paddle until it is launched. */
function restingBall(paddleX: number): Ball {
  return { vx: 0, vy: 0, x: paddleX, y: PADDLE_Y - BALL_RADIUS };
}

function rowsFor(level: number): number {
  return Math.min(4 + level, 8);
}

function sliceStep(
  play: Play,
  seconds: number,
  paddleWidth: number,
  level: number,
  dropChance: number,
  random: () => number
): { events: Event[]; play: Play } {
  const events: Event[] = [];
  const radius = ballRadius(play);
  const rows = rowsFor(level);
  const isFire = play.powers.fire > 0;
  const isBlast = play.powers.blast > 0;
  let { bricks, drops, explosions, score } = play;
  const flying: Ball[] = [];

  for (const start of play.balls) {
    const moved = moveBall(start, seconds, play, paddleWidth, events);
    const { x, y } = moved;
    let { vx, vy } = moved;

    // Bricks: a normal ball breaks at most one per slice, which is plenty at these speeds. A fire
    // ball breaks every brick it touches and keeps going.
    for (let index = 0; index < bricks.length; index++) {
      const brick = bricks[index] as Brick;
      if (!brick.alive) continue;
      const axis = brickHit({ vx, vy, x, y }, brick, radius);
      if (!axis) continue;

      if (!isFire) {
        if (axis === 'x') vx = -vx;
        else vy = -vy;
      }

      const broken = isBlast ? blastArea(bricks, index) : [index];
      const gone = new Set(broken);
      bricks = bricks.map((candidate, candidateIndex) =>
        gone.has(candidateIndex) ? { ...candidate, alive: false } : candidate
      );

      for (const brokenIndex of broken) {
        const hit = bricks[brokenIndex] as Brick;
        score += brickPoints(hit.row, rows);

        if (random() < dropChanceFor(dropChance, level)) {
          const kinds = unlockedPowers(level);
          const kind = kinds[Math.floor(random() * kinds.length)] as PowerKind;
          drops = [...drops, { kind, x: hit.x + BRICK_WIDTH / 2, y: hit.y + BRICK_HEIGHT }];
        }
      }

      events.push('brick');

      if (isBlast) {
        events.push('explosion');
        explosions = [
          ...explosions,
          { age: 0, x: brick.x + BRICK_WIDTH / 2, y: brick.y + BRICK_HEIGHT / 2 },
        ];
      }

      if (!isFire) break;
    }

    if (y - radius <= FIELD_HEIGHT) flying.push({ vx, vy, x, y });
  }

  if (flying.length === 0) events.push('floor');

  return {
    events,
    play: {
      ...play,
      balls: flying.length > 0 ? flying : play.balls,
      bricks,
      drops,
      explosions,
      score,
    },
  };
}

/** Turns each ball into three, fanned out, as far as the limit allows. */
function splitBalls(balls: Ball[]): Ball[] {
  const result = [...balls];

  for (const ball of balls) {
    for (const turn of [-SPLIT_ANGLE, SPLIT_ANGLE]) {
      if (result.length >= MAX_BALLS) return result;
      result.push({
        vx: ball.vx * Math.cos(turn) - ball.vy * Math.sin(turn),
        vy: ball.vx * Math.sin(turn) + ball.vy * Math.cos(turn),
        x: ball.x,
        y: ball.y,
      });
    }
  }

  return result;
}
