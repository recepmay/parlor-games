import type { Difficulty } from '@/types/game';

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
export const MAX_SLICE_SECONDS = 1 / 120;

export interface Ball {
  vx: number;
  vy: number;
  x: number;
  y: number;
}

export interface Brick {
  alive: boolean;
  row: number;
  x: number;
  y: number;
}

export interface Rules {
  /** Paddle width in units. */
  paddleWidth: number;
  /** Ball speed on level 1, in units per second. */
  speed: number;
}

export const RULES: Record<Difficulty, Rules> = {
  easy: { paddleWidth: 34, speed: 70 },
  hard: { paddleWidth: 22, speed: 95 },
  medium: { paddleWidth: 28, speed: 82 },
};

export type Event = 'brick' | 'floor' | 'none' | 'paddle' | 'wall';

export interface Play {
  ball: Ball;
  bricks: Brick[];
  /** Paddle centre. */
  paddleX: number;
  score: number;
  /** True while the ball rides on the paddle waiting for a launch. */
  waiting: boolean;
}

/**
 * Move the ball by `seconds`, in small slices. Returns the new play state and what happened.
 * `floor` means the ball was lost; the caller decides about lives.
 */
export function advance(
  play: Play,
  seconds: number,
  paddleWidth: number,
  level: number
): { events: Event[]; play: Play } {
  if (play.waiting) return { events: [], play: { ...play, ball: restingBall(play.paddleX) } };
  const events: Event[] = [];
  let current = play;
  let remaining = seconds;
  while (remaining > 0) {
    const slice = Math.min(remaining, MAX_SLICE_SECONDS);
    remaining -= slice;
    const result = sliceStep(current, slice, paddleWidth, level);
    current = result.play;
    events.push(...result.events);
    if (result.events.includes('floor')) break;
  }
  return { events, play: current };
}

export function ballSpeed(rules: Rules, level: number): number {
  return rules.speed * (1 + 0.12 * (level - 1));
}

export function brickCount(level: number): number {
  return rowsFor(level) * BRICK_COLUMNS;
}

/** Which axis a circle at (x, y) hit a brick on, or null if it missed. */
export function brickHit(ball: Ball, brick: Brick): 'x' | 'y' | null {
  const nearestX = Math.min(Math.max(ball.x, brick.x), brick.x + BRICK_WIDTH);
  const nearestY = Math.min(Math.max(ball.y, brick.y), brick.y + BRICK_HEIGHT);
  const offsetX = ball.x - nearestX;
  const offsetY = ball.y - nearestY;
  if (offsetX * offsetX + offsetY * offsetY > BALL_RADIUS * BALL_RADIUS) return null;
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
    ball: { ...play.ball, vx: speed * Math.sin(sideways), vy: -speed * Math.cos(sideways) },
    waiting: false,
  };
}

export function levelCleared(play: Play): boolean {
  return play.bricks.every((brick) => !brick.alive);
}

/** Start a level: a full wall, the paddle in the middle and the ball resting on it. */
export function newLevel(level: number, score: number): Play {
  return {
    ball: restingBall(FIELD_WIDTH / 2),
    bricks: createBricks(level),
    paddleX: FIELD_WIDTH / 2,
    score,
    waiting: true,
  };
}

/** The ball resting on the paddle, which follows the paddle until it is launched. */
export function restingBall(paddleX: number): Ball {
  return { vx: 0, vy: 0, x: paddleX, y: PADDLE_Y - BALL_RADIUS };
}

function rowsFor(level: number): number {
  return Math.min(4 + level, 8);
}

function sliceStep(
  play: Play,
  seconds: number,
  paddleWidth: number,
  level: number
): { events: Event[]; play: Play } {
  const events: Event[] = [];
  let { vx, vy, x, y } = play.ball;
  const speed = Math.hypot(vx, vy);
  x += vx * seconds;
  y += vy * seconds;

  if (x - BALL_RADIUS < 0) {
    x = BALL_RADIUS;
    vx = Math.abs(vx);
    events.push('wall');
  } else if (x + BALL_RADIUS > FIELD_WIDTH) {
    x = FIELD_WIDTH - BALL_RADIUS;
    vx = -Math.abs(vx);
    events.push('wall');
  }
  if (y - BALL_RADIUS < 0) {
    y = BALL_RADIUS;
    vy = Math.abs(vy);
    events.push('wall');
  }

  // Paddle: only from above, so a ball that slips past it cannot be rescued from below.
  const paddleLeft = play.paddleX - paddleWidth / 2;
  if (
    vy > 0 &&
    y + BALL_RADIUS >= PADDLE_Y &&
    y - BALL_RADIUS <= PADDLE_Y + PADDLE_HEIGHT &&
    x >= paddleLeft - BALL_RADIUS &&
    x <= paddleLeft + paddleWidth + BALL_RADIUS
  ) {
    const offset = Math.min(Math.max((x - play.paddleX) / (paddleWidth / 2), -1), 1);
    const angle = offset * MAX_BOUNCE_ANGLE;
    vx = Math.sin(angle) * speed;
    vy = -Math.cos(angle) * speed;
    y = PADDLE_Y - BALL_RADIUS;
    events.push('paddle');
  }

  // Bricks: break at most one per slice, which is plenty at these speeds.
  let score = play.score;
  let bricks = play.bricks;
  const rows = rowsFor(level);
  for (let index = 0; index < bricks.length; index++) {
    const brick = bricks[index] as Brick;
    if (!brick.alive) continue;
    const axis = brickHit({ vx, vy, x, y }, brick);
    if (!axis) continue;
    if (axis === 'x') vx = -vx;
    else vy = -vy;
    bricks = bricks.map((candidate, candidateIndex) =>
      candidateIndex === index ? { ...candidate, alive: false } : candidate
    );
    score += brickPoints(brick.row, rows);
    events.push('brick');
    break;
  }

  if (y - BALL_RADIUS > FIELD_HEIGHT) {
    events.push('floor');
  }

  return { events, play: { ...play, ball: { vx, vy, x, y }, bricks, score } };
}
