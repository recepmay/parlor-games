import { describe, expect, it } from 'vitest';

import {
  BALL_RADIUS,
  centreOn,
  clampPaddle,
  COURT_HEIGHT,
  COURT_WIDTH,
  cpuTarget,
  MAX_SPEED,
  moveToward,
  newGame,
  PADDLE_HEIGHT,
  PADDLE_MARGIN,
  PADDLE_WIDTH,
  type PaddleDuelState,
  serve,
  START_SPEED,
  step,
  winner,
  WINNING_SCORE,
} from './paddle-duel.logic';

/** A game with the ball already in play, so `step` moves it. */
const live = (overrides: Partial<PaddleDuelState> = {}): PaddleDuelState => ({
  ...newGame(),
  serveIn: 0,
  ...overrides,
});

describe('paddle duel serve', () => {
  it('starts in the middle, heading toward the requested side at the starting speed', () => {
    const toRight = serve('right');
    const toLeft = serve('left');

    expect(toRight.x).toBe(COURT_WIDTH / 2);
    expect(toRight.vx).toBeGreaterThan(0);
    expect(toLeft.vx).toBeLessThan(0);
    expect(Math.hypot(toRight.vx, toRight.vy)).toBeCloseTo(START_SPEED, 5);
  });

  it('holds the ball still until the serve delay is over', () => {
    const state = newGame();
    const after = step(state, 0.2);

    expect(after.ball).toEqual(state.ball);
    expect(after.serveIn).toBeLessThan(state.serveIn);
  });
});

describe('paddle duel ball physics', () => {
  it('bounces off the top and bottom walls', () => {
    const top = step(
      live({ ball: { speed: 70, vx: 0, vy: -70, x: 80, y: BALL_RADIUS + 0.2 } }),
      0.05
    );

    const bottom = step(
      live({ ball: { speed: 70, vx: 0, vy: 70, x: 80, y: COURT_HEIGHT - BALL_RADIUS - 0.2 } }),
      0.05
    );

    expect(top.ball.vy).toBeGreaterThan(0);
    expect(bottom.ball.vy).toBeLessThan(0);
  });

  it('bounces off a paddle, sending the ball back faster', () => {
    const faceX = PADDLE_MARGIN + PADDLE_WIDTH + BALL_RADIUS + 0.5;

    const state = live({
      ball: { speed: 70, vx: -70, vy: 0, x: faceX, y: 50 },
      left: centreOn(50),
    });

    const after = step(state, 0.02);

    expect(after.ball.vx).toBeGreaterThan(0);
    expect(after.ball.speed).toBeGreaterThan(70);
  });

  it('sends the ball off at a steeper angle when it hits the edge of the paddle', () => {
    const faceX = PADDLE_MARGIN + PADDLE_WIDTH + BALL_RADIUS + 0.5;
    const paddleTop = centreOn(50);

    const centre = step(
      live({ ball: { speed: 70, vx: -70, vy: 0, x: faceX, y: 50 }, left: paddleTop }),
      0.02
    );

    const edge = step(
      live({
        ball: { speed: 70, vx: -70, vy: 0, x: faceX, y: paddleTop + PADDLE_HEIGHT - 1 },
        left: paddleTop,
      }),
      0.02
    );

    expect(Math.abs(edge.ball.vy)).toBeGreaterThan(Math.abs(centre.ball.vy));
  });

  it('never exceeds the maximum speed', () => {
    let state = live({
      ball: { speed: MAX_SPEED, vx: -MAX_SPEED, vy: 0, x: 12, y: 50 },
      left: centreOn(50),
    });
    state = step(state, 0.02);

    expect(state.ball.speed).toBeLessThanOrEqual(MAX_SPEED);
  });

  it('scores for the right side when the ball passes the left paddle, then serves again', () => {
    const state = live({ ball: { speed: 70, vx: -70, vy: 0, x: -1, y: 5 }, left: centreOn(90) });
    const after = step(state, 0.05);

    expect(after.scores).toEqual({ left: 0, right: 1 });
    expect(after.ball.x).toBe(COURT_WIDTH / 2);
    expect(after.serveIn).toBeGreaterThan(0);
  });

  it('scores for the left side when the ball passes the right paddle', () => {
    const state = live({
      ball: { speed: 70, vx: 70, vy: 0, x: COURT_WIDTH + 1, y: 5 },
      right: centreOn(90),
    });

    expect(step(state, 0.05).scores).toEqual({ left: 1, right: 0 });
  });
});

describe('paddle duel match', () => {
  it('ends when a side reaches the winning score and then stops moving', () => {
    const finished = live({ scores: { left: WINNING_SCORE, right: 2 } });

    expect(winner(finished)).toBe('left');
    expect(step(finished, 0.5)).toBe(finished);
    expect(winner(live({ scores: { left: 4, right: 4 } }))).toBeNull();
  });
});

describe('paddle duel paddles', () => {
  it('keeps a paddle inside the court', () => {
    expect(clampPaddle(-10)).toBe(0);
    expect(clampPaddle(500)).toBe(COURT_HEIGHT - PADDLE_HEIGHT);
  });

  it('moves the CPU paddle toward the target no faster than its speed', () => {
    const top = centreOn(50);
    const next = moveToward(top, 90, 40, 0.1);

    expect(next - top).toBeCloseTo(4, 5);
    expect(moveToward(top, 50, 40, 0.1)).toBeCloseTo(top, 5);
  });

  it('only chases the ball when it is coming toward the CPU', () => {
    const incoming = { speed: 70, vx: 70, vy: 0, x: 100, y: 20 };

    expect(cpuTarget(incoming, 0)).toBe(20);
    expect(cpuTarget({ ...incoming, vx: -70 }, 0)).toBe(COURT_HEIGHT / 2);
  });
});
