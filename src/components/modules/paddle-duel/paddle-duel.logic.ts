import type { Difficulty } from '@/types/game';

import { chance, randomBetween } from '@/libraries/utilities/game/random';

/** The court is 160 × 100 units. The canvas scales it to whatever size is on screen. */
export const COURT_WIDTH = 160;
export const COURT_HEIGHT = 100;
export const PADDLE_WIDTH = 3;
export const PADDLE_HEIGHT = 20;
export const PADDLE_MARGIN = 6;
export const BALL_RADIUS = 2.2;
export const WINNING_SCORE = 5;

/** Ball speed in units per second. It grows by `SPEED_GAIN` on every paddle hit, up to the cap. */
export const START_SPEED = 70;
export const MAX_SPEED = 170;
const SPEED_GAIN = 1.06;
export const PADDLE_SPEED = 95;

/** The most the ball can leave a paddle at, measured from the horizontal. */
const MAX_BOUNCE_ANGLE = (Math.PI / 180) * 60;
const SERVE_DELAY_SECONDS = 0.9;

export interface Ball {
  speed: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

/** How the CPU paddle behaves on each level. */
export interface CpuProfile {
  /** How far off the ball's height the CPU may aim, in units. */
  aimError: number;
  speed: number;
}

export interface PaddleDuelState {
  ball: Ball;
  /** Paddle tops. */
  left: number;
  right: number;
  scores: Record<Side, number>;
  /** Seconds before the ball is put into play again. */
  serveIn: number;
}

export type Side = 'left' | 'right';

export const CPU_PROFILES: Record<Difficulty, CpuProfile> = {
  easy: { aimError: 14, speed: 40 },
  hard: { aimError: 2, speed: 90 },
  medium: { aimError: 7, speed: 62 },
};

export interface Input {
  /** −1 moves a paddle up, 1 moves it down, 0 leaves it. */
  left: number;
  right: number;
}

/** A paddle top that centres the paddle on a given height. */
export function centreOn(height: number): number {
  return clampPaddle(height - PADDLE_HEIGHT / 2);
}

export function clampPaddle(top: number): number {
  return Math.min(Math.max(top, 0), COURT_HEIGHT - PADDLE_HEIGHT);
}

/** Where the CPU paddle wants its centre to be: the ball's height, plus a per-point aiming error. */
export function cpuTarget(ball: Ball, aimOffset: number): number {
  return ball.vx > 0 ? ball.y + aimOffset : COURT_HEIGHT / 2;
}

/** Move a paddle toward a target centre height at no more than `speed` units per second. */
export function moveToward(
  top: number,
  targetCentre: number,
  speed: number,
  seconds: number
): number {
  const difference = targetCentre - (top + PADDLE_HEIGHT / 2);
  const step = Math.min(Math.abs(difference), speed * seconds) * Math.sign(difference);

  return clampPaddle(top + step);
}

export function newGame(serveTo: Side = 'right'): PaddleDuelState {
  return {
    ball: serve(serveTo),
    left: centreOn(COURT_HEIGHT / 2),
    right: centreOn(COURT_HEIGHT / 2),
    scores: { left: 0, right: 0 },
    serveIn: SERVE_DELAY_SECONDS,
  };
}

/** The CPU gets a fresh aiming error for each point, so it is not perfect even on hard. */
export function rollAimOffset(profile: CpuProfile): number {
  return chance(0.5) ? randomBetween(0, profile.aimError) : -randomBetween(0, profile.aimError);
}

/** A ball in the middle of the court, heading for `toward` at a gentle random angle. */
export function serve(toward: Side): Ball {
  const angle = randomBetween(-0.45, 0.45);
  const direction = toward === 'right' ? 1 : -1;

  return {
    speed: START_SPEED,
    vx: Math.cos(angle) * START_SPEED * direction,
    vy: Math.sin(angle) * START_SPEED,
    x: COURT_WIDTH / 2,
    y: COURT_HEIGHT / 2,
  };
}

/**
 * Advance the game by `seconds`. Pure: returns a new state. The caller moves the paddles first
 * (keys, pointer or CPU) and passes the new tops in `state`.
 */
export function step(state: PaddleDuelState, seconds: number): PaddleDuelState {
  if (winner(state)) return state;
  if (state.serveIn > 0) return { ...state, serveIn: Math.max(0, state.serveIn - seconds) };

  let { speed, vx, vy, x, y } = state.ball;
  x += vx * seconds;
  y += vy * seconds;

  // Top and bottom walls.
  if (y - BALL_RADIUS < 0) {
    y = BALL_RADIUS;
    vy = Math.abs(vy);
  } else if (y + BALL_RADIUS > COURT_HEIGHT) {
    y = COURT_HEIGHT - BALL_RADIUS;
    vy = -Math.abs(vy);
  }

  // Paddles.
  const leftFace = PADDLE_MARGIN + PADDLE_WIDTH;
  const rightFace = COURT_WIDTH - PADDLE_MARGIN - PADDLE_WIDTH;

  if (vx < 0 && x - BALL_RADIUS <= leftFace && x + BALL_RADIUS >= PADDLE_MARGIN) {
    if (y + BALL_RADIUS >= state.left && y - BALL_RADIUS <= state.left + PADDLE_HEIGHT) {
      speed = Math.min(speed * SPEED_GAIN, MAX_SPEED);
      ({ vx, vy } = bounce(y, state.left, speed, 1));
      x = leftFace + BALL_RADIUS;
    }
  } else if (
    vx > 0 &&
    x + BALL_RADIUS >= rightFace &&
    x - BALL_RADIUS <= COURT_WIDTH - PADDLE_MARGIN
  ) {
    if (y + BALL_RADIUS >= state.right && y - BALL_RADIUS <= state.right + PADDLE_HEIGHT) {
      speed = Math.min(speed * SPEED_GAIN, MAX_SPEED);
      ({ vx, vy } = bounce(y, state.right, speed, -1));
      x = rightFace - BALL_RADIUS;
    }
  }

  // Goals: the ball has gone past a paddle.
  if (x + BALL_RADIUS < 0) return pointTo(state, 'right');
  if (x - BALL_RADIUS > COURT_WIDTH) return pointTo(state, 'left');

  return { ...state, ball: { speed, vx, vy, x, y } };
}

export function winner(state: PaddleDuelState): null | Side {
  if (state.scores.left >= WINNING_SCORE) return 'left';
  if (state.scores.right >= WINNING_SCORE) return 'right';

  return null;
}

/** Where on the paddle the ball struck decides the angle: the edges send it off steeply. */
function bounce(ballY: number, paddleTop: number, speed: number, direction: -1 | 1) {
  const offset = Math.min(
    Math.max((ballY - (paddleTop + PADDLE_HEIGHT / 2)) / (PADDLE_HEIGHT / 2), -1),
    1
  );

  const angle = offset * MAX_BOUNCE_ANGLE;

  return { vx: Math.cos(angle) * speed * direction, vy: Math.sin(angle) * speed };
}

/** Score a point for `scorer` and serve the next ball toward the player who just conceded it. */
function pointTo(state: PaddleDuelState, scorer: Side): PaddleDuelState {
  const scores = { ...state.scores, [scorer]: state.scores[scorer] + 1 };

  return {
    ...state,
    ball: serve(scorer === 'left' ? 'right' : 'left'),
    scores,
    serveIn: SERVE_DELAY_SECONDS,
  };
}
