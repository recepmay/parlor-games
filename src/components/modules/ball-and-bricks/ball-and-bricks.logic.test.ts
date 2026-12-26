import { describe, expect, it } from 'vitest';

import {
  advance,
  type Ball,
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
  dropChanceFor,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  launch,
  levelCleared,
  MAX_BALLS,
  newLevel,
  noPowers,
  PADDLE_Y,
  type Play,
  POWER_KINDS,
  POWER_SECONDS,
  type PowerKind,
  RULES,
  serveAgain,
  unlockedPowers,
} from './ball-and-bricks.logic';

const PADDLE = RULES.medium.paddleWidth;

/** A level in play with a custom ball and an optional single brick. */
const playWith = ({ ball, ...overrides }: Partial<Play> & { ball?: Ball }): Play => ({
  ...newLevel(1, 0),
  ...(ball ? { balls: [ball] } : {}),
  waiting: false,
  ...overrides,
});

describe('ball and bricks setup', () => {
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
    expect(moved.balls[0]?.x).toBe(100);

    const launched = launch(start, 80);
    expect(launched.waiting).toBe(false);
    expect(launched.balls[0]!.vy).toBeLessThan(0);
    expect(Math.hypot(launched.balls[0]!.vx, launched.balls[0]!.vy)).toBeCloseTo(80, 5);
  });

  it('speeds the ball up on later levels and keeps the paddle inside the field', () => {
    expect(ballSpeed(RULES.medium, 3)).toBeGreaterThan(ballSpeed(RULES.medium, 1));
    expect(clampPaddle(-5, PADDLE)).toBe(PADDLE / 2);
    expect(clampPaddle(999, PADDLE)).toBe(FIELD_WIDTH - PADDLE / 2);
  });
});

describe('ball and bricks collisions', () => {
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

    expect(left.play.balls[0]!.vx).toBeGreaterThan(0);
    expect(right.play.balls[0]!.vx).toBeLessThan(0);
    expect(top.play.balls[0]!.vy).toBeGreaterThan(0);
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
    expect(centre.play.balls[0]!.vy).toBeLessThan(0);
    expect(Math.abs(edge.play.balls[0]!.vx)).toBeGreaterThan(Math.abs(centre.play.balls[0]!.vx));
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
    expect(result.play.balls[0]!.vy).toBeGreaterThan(0);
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

describe('ball and bricks progress', () => {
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

describe('ball and bricks power-ups', () => {
  const ALWAYS = () => 0;

  const powered = (kind: PowerKind, overrides: Partial<Play> = {}): Play =>
    playWith({ powers: { ...noPowers(), [kind]: POWER_SECONDS }, ...overrides });

  const bottomBrick = createBricks(1).at(-1)!;

  const belowBottomBrick: Ball = {
    vx: 0,
    vy: -80,
    x: bottomBrick.x + BRICK_WIDTH / 2,
    y: bottomBrick.y + BRICK_HEIGHT + BALL_RADIUS + 0.2,
  };

  it('drops a package from a broken brick only when the chance comes up', () => {
    const lucky = advance(playWith({ ball: belowBottomBrick }), 0.05, PADDLE, 1, 1, ALWAYS);
    expect(lucky.play.drops).toHaveLength(1);
    expect(POWER_KINDS).toContain(lucky.play.drops[0]?.kind);

    const unlucky = advance(playWith({ ball: belowBottomBrick }), 0.05, PADDLE, 1, 0, ALWAYS);
    expect(unlucky.play.drops).toHaveLength(0);
  });

  it('catches a timed power with the paddle and runs it out', () => {
    const above = { kind: 'fire' as const, x: 80, y: PADDLE_Y - 8 };

    const caught = advance(
      playWith({ ball: { vx: 0, vy: 0, x: 10, y: 20 }, drops: [above], paddleX: 80 }),
      0.2,
      PADDLE,
      1
    );

    expect(caught.events).toContain('power-up');
    expect(caught.play.drops).toHaveLength(0);
    expect(caught.play.powers.fire).toBeGreaterThan(POWER_SECONDS - 0.5);
    expect(advance(caught.play, POWER_SECONDS + 1, PADDLE, 1).play.powers.fire).toBe(0);
  });

  it('misses a package that falls beside the paddle', () => {
    const missed = { kind: 'big' as const, x: 10, y: PADDLE_Y - 8 };

    const result = advance(
      playWith({ ball: { vx: 0, vy: 0, x: 150, y: 20 }, drops: [missed], paddleX: 120 }),
      0.5,
      PADDLE,
      1
    );

    expect(result.play.powers.big).toBe(0);
    expect(result.play.drops).toHaveLength(0);
  });

  it('splits every ball into three with a multi ball, up to the limit', () => {
    const above = { kind: 'multi' as const, x: 80, y: PADDLE_Y - 8 };
    const ball = { vx: 0, vy: -80, x: 80, y: 60 };
    const result = advance(playWith({ ball, drops: [above], paddleX: 80 }), 0.2, PADDLE, 1);

    expect(result.play.balls).toHaveLength(3);
    expect(new Set(result.play.balls.map((each) => Math.sign(each.vx))).size).toBe(3);

    const crowded = playWith({
      balls: Array.from({ length: MAX_BALLS - 1 }, () => ({ ...ball })),
      drops: [above],
      paddleX: 80,
    });

    expect(advance(crowded, 0.2, PADDLE, 1).play.balls).toHaveLength(MAX_BALLS);
  });

  it('only loses a life when the last ball falls', () => {
    const falling = { vx: 0, vy: 90, x: 10, y: FIELD_HEIGHT - 1 };
    const safe = { vx: 0, vy: 0, x: 100, y: 20 };
    const paddleFar = { paddleX: 140 };

    expect(
      advance(playWith({ balls: [falling, safe], ...paddleFar }), 0.3, PADDLE, 1).events
    ).not.toContain('floor');
    expect(
      advance(playWith({ balls: [falling, safe], ...paddleFar }), 0.3, PADDLE, 1).play.balls
    ).toHaveLength(1);
    expect(advance(playWith({ balls: [falling], ...paddleFar }), 0.3, PADDLE, 1).events).toContain(
      'floor'
    );
  });

  it('passes straight through bricks with a fire ball', () => {
    const result = advance(powered('fire', { balls: [belowBottomBrick] }), 0.05, PADDLE, 1);

    expect(result.events).toContain('brick');
    expect(result.play.balls[0]?.vy).toBeLessThan(0);
  });

  it('hits bricks from further away with a big ball', () => {
    const near = { ...belowBottomBrick, y: belowBottomBrick.y + 1 };

    expect(advance(playWith({ ball: near }), 0.001, PADDLE, 1).events).not.toContain('brick');
    expect(advance(powered('big', { balls: [near] }), 0.001, PADDLE, 1).events).toContain('brick');
  });

  it('breaks the bricks around the hit one with an explosive ball', () => {
    const result = advance(powered('blast', { balls: [belowBottomBrick] }), 0.05, PADDLE, 1);
    const broken = result.play.bricks.filter((brick) => !brick.alive).length;

    // The hit brick is in the last row and the last column, so it has three neighbours.
    expect(broken).toBeGreaterThanOrEqual(4);
    expect(result.events).toContain('explosion');
    expect(result.play.explosions).toHaveLength(1);
    expect(advance(result.play, 1, PADDLE, 1).play.explosions).toHaveLength(0);
  });

  it('serves a single plain ball again after a lost ball', () => {
    const messy = powered('fire', { drops: [{ kind: 'big', x: 5, y: 5 }] });
    const served = serveAgain(messy);

    expect(served.balls).toHaveLength(1);
    expect(served.waiting).toBe(true);
    expect(served.drops).toHaveLength(0);
    expect(served.powers).toEqual(noPowers());
  });

  it('hands out few packages on level 1 and more later', () => {
    expect(dropChanceFor(0.1, 1)).toBeLessThan(dropChanceFor(0.1, 2));
    expect(dropChanceFor(0.1, 2)).toBeLessThan(dropChanceFor(0.1, 3));
    expect(dropChanceFor(0.1, 3)).toBeCloseTo(0.1);
  });

  it('keeps the strong balls for the later levels', () => {
    expect(unlockedPowers(1)).toEqual(['big']);
    expect(unlockedPowers(2)).toEqual(['multi', 'big']);
    expect(unlockedPowers(3)).toEqual(POWER_KINDS);
  });
});
