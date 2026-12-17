import { describe, expect, it } from 'vitest';

import {
  advance,
  BALL_RADIUS,
  ballSpeed,
  BRICK_COLUMNS,
  BRICK_HEIGHT,
  BRICK_WIDTH,
  brickCount,
  brickHit,
  brickPoints,
  clampPaddle,
  createBricks,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  launch,
  levelCleared,
  newLevel,
  PADDLE_Y,
  type Play,
  RULES,
} from './brick-breaker.logic';

const PADDLE = RULES.medium.paddleWidth;

/** A level in play with a custom ball and an optional single brick. */
const playWith = (overrides: Partial<Play>): Play => ({
  ...newLevel(1, 0),
  waiting: false,
  ...overrides,
});

describe('brick breaker setup', () => {
  it('builds a full wall that grows with the level', () => {
    expect(createBricks(1)).toHaveLength(brickCount(1));
    expect(brickCount(2)).toBeGreaterThan(brickCount(1));
    expect(brickCount(1)).toBe(5 * BRICK_COLUMNS);
  });

  it('keeps every brick inside the field', () => {
    createBricks(3).forEach((brick) => {
      expect(brick.x).toBeGreaterThanOrEqual(0);
      expect(brick.x + BRICK_WIDTH).toBeLessThanOrEqual(FIELD_WIDTH);
      expect(brick.y + BRICK_HEIGHT).toBeLessThan(PADDLE_Y);
    });
  });

  it('keeps the ball on the paddle until it is launched, then sends it upward', () => {
    const start = newLevel(1, 0);
    const moved = advance({ ...start, paddleX: 100 }, 0.1, PADDLE, 1).play;

    expect(moved.waiting).toBe(true);
    expect(moved.ball.x).toBe(100);

    const launched = launch(start, 80);
    expect(launched.waiting).toBe(false);
    expect(launched.ball.vy).toBeLessThan(0);
    expect(Math.hypot(launched.ball.vx, launched.ball.vy)).toBeCloseTo(80, 5);
  });

  it('speeds the ball up on later levels and keeps the paddle inside the field', () => {
    expect(ballSpeed(RULES.medium, 3)).toBeGreaterThan(ballSpeed(RULES.medium, 1));
    expect(clampPaddle(-5, PADDLE)).toBe(PADDLE / 2);
    expect(clampPaddle(999, PADDLE)).toBe(FIELD_WIDTH - PADDLE / 2);
  });
});

describe('brick breaker collisions', () => {
  it('bounces off the side and top walls', () => {
    const left = advance(
      playWith({ ball: { vx: -80, vy: 0, x: BALL_RADIUS + 0.1, y: 90 } }),
      0.05,
      PADDLE,
      1
    );
    const right = advance(
      playWith({ ball: { vx: 80, vy: 0, x: FIELD_WIDTH - BALL_RADIUS - 0.1, y: 90 } }),
      0.05,
      PADDLE,
      1
    );
    const top = advance(
      playWith({ ball: { vx: 0, vy: -80, x: 80, y: BALL_RADIUS + 0.1 } }),
      0.05,
      PADDLE,
      1
    );

    expect(left.play.ball.vx).toBeGreaterThan(0);
    expect(right.play.ball.vx).toBeLessThan(0);
    expect(top.play.ball.vy).toBeGreaterThan(0);
  });

  it('bounces off the paddle, angling by where it lands', () => {
    const centre = advance(
      playWith({ ball: { vx: 0, vy: 80, x: 80, y: PADDLE_Y - BALL_RADIUS - 0.2 }, paddleX: 80 }),
      0.05,
      PADDLE,
      1
    );
    const edge = advance(
      playWith({
        ball: { vx: 0, vy: 80, x: 80 + PADDLE / 2 - 1, y: PADDLE_Y - BALL_RADIUS - 0.2 },
        paddleX: 80,
      }),
      0.05,
      PADDLE,
      1
    );

    expect(centre.events).toContain('paddle');
    expect(centre.play.ball.vy).toBeLessThan(0);
    expect(Math.abs(edge.play.ball.vx)).toBeGreaterThan(Math.abs(centre.play.ball.vx));
  });

  it('removes a brick that is hit, scores it and reverses the ball', () => {
    // A brick in the bottom row, so no other brick sits directly below it.
    const target = createBricks(1).at(-1)!;
    const play = playWith({
      ball: {
        vx: 0,
        vy: -80,
        x: target.x + BRICK_WIDTH / 2,
        y: target.y + BRICK_HEIGHT + BALL_RADIUS + 0.2,
      },
    });
    const result = advance(play, 0.05, PADDLE, 1);

    expect(result.events).toContain('brick');
    expect(result.play.bricks.filter((brick) => !brick.alive)).toHaveLength(1);
    expect(result.play.score).toBe(brickPoints(target.row, 5));
    expect(result.play.ball.vy).toBeGreaterThan(0);
  });

  it('reports the ball falling past the paddle as a lost ball', () => {
    const result = advance(
      playWith({ ball: { vx: 0, vy: 90, x: 10, y: FIELD_HEIGHT - 1 }, paddleX: 140 }),
      0.3,
      PADDLE,
      1
    );

    expect(result.events).toContain('floor');
  });

  it('does not let a fast ball skip through a brick', () => {
    const target = createBricks(1).at(-1)!;
    const play = playWith({
      ball: { vx: 0, vy: -400, x: target.x + BRICK_WIDTH / 2, y: target.y + BRICK_HEIGHT + 12 },
    });

    expect(advance(play, 0.1, PADDLE, 1).events).toContain('brick');
  });

  it('detects hits on the side of a brick as horizontal', () => {
    const [target] = createBricks(1) as [ReturnType<typeof createBricks>[number]];
    const side = { vx: 80, vy: 0, x: target.x - BALL_RADIUS + 0.5, y: target.y + BRICK_HEIGHT / 2 };

    expect(brickHit(side, target)).toBe('x');
    expect(brickHit({ ...side, x: -50 }, target)).toBeNull();
  });
});

describe('brick breaker progress', () => {
  it('rewards higher rows with more points', () => {
    expect(brickPoints(0, 5)).toBeGreaterThan(brickPoints(4, 5));
  });

  it('knows when the wall is cleared', () => {
    const play = newLevel(1, 0);

    expect(levelCleared(play)).toBe(false);
    expect(
      levelCleared({ ...play, bricks: play.bricks.map((brick) => ({ ...brick, alive: false })) })
    ).toBe(true);
  });
});
