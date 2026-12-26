import { describe, expect, it } from 'vitest';

import {
  advance,
  BALL_RADIUS,
  CAMERA_ANCHOR,
  COLOR_COUNT,
  FIELD_HEIGHT,
  hitsObstacle,
  jump,
  kindsAt,
  newPlay,
  type Obstacle,
  type Play,
  RING,
  RULES,
  sectionColor,
} from './color-gates.logic';

const rules = RULES.medium;
const alwaysZero = () => 0;
const SECTION = Math.PI / 2;

const obstacleOf = (overrides: Partial<Obstacle>): Obstacle => ({
  angle: 0,
  direction: 1,
  kind: 'ring',
  passed: false,
  speed: 0,
  switcherTaken: true,
  switcherY: 10000,
  y: -100,
  ...overrides,
});

const playWith = (obstacle: Obstacle, overrides: Partial<Play> = {}): Play => ({
  ballY: 0,
  cameraTop: -CAMERA_ANCHOR,
  color: 0,
  createdCount: 1,
  obstacles: [obstacle],
  score: 0,
  status: 'playing',
  velocity: 0,
  ...overrides,
});

describe('a new course', () => {
  it('starts with rings only and reaches well above the screen', () => {
    const play = newPlay(rules, alwaysZero);

    expect(play.obstacles.every((obstacle, index) => index >= 2 || obstacle.kind === 'ring')).toBe(
      true
    );
    expect(play.obstacles.length).toBeGreaterThanOrEqual(3);
    expect(play.obstacles[play.obstacles.length - 1]!.y).toBeLessThan(play.cameraTop - 400);
    expect(play.createdCount).toBe(play.obstacles.length);
  });

  it('adds new kinds of obstacle as the course goes on', () => {
    expect(kindsAt(0)).toEqual(['ring']);
    expect(kindsAt(2)).toContain('cross');
    expect(kindsAt(4)).toContain('bars');
    expect(kindsAt(8)).toContain('double-ring');
  });
});

describe('the ball', () => {
  it('falls with gravity and jumps upward', () => {
    const start = playWith(obstacleOf({ y: -2000 }));
    const falling = advance(start, 0.1, rules, alwaysZero).play;
    const jumped = advance(jump(start), 0.1, rules, alwaysZero).play;

    expect(falling.ballY).toBeGreaterThan(0);
    expect(jumped.ballY).toBeLessThan(0);
  });

  it('is followed by a camera that only moves up', () => {
    const rising = advance(
      playWith(obstacleOf({ y: -2000 }), { ballY: -400, cameraTop: -300 }),
      0.01,
      rules,
      alwaysZero
    ).play;

    const falling = advance(
      playWith(obstacleOf({ y: -2000 }), { ballY: 0, cameraTop: -300 }),
      0.1,
      rules,
      alwaysZero
    ).play;

    expect(rising.cameraTop).toBeLessThan(-300);
    expect(falling.cameraTop).toBe(-300);
  });

  it('ends the run when it falls below the screen', () => {
    const play = playWith(obstacleOf({ y: -2000 }), {
      ballY: FIELD_HEIGHT - CAMERA_ANCHOR + 8,
      velocity: 300,
    });

    const result = advance(play, 0.1, rules, alwaysZero);

    expect(result.events).toContain('fell');
    expect(result.play.status).toBe('lost');
  });

  it('ignores a jump once the run is over', () => {
    const over = { ...playWith(obstacleOf({})), status: 'lost' as const };

    expect(jump(over)).toBe(over);
    expect(advance(over, 1, rules).play).toBe(over);
  });
});

describe('colour sections', () => {
  it('finds the section at an angle and follows the turn', () => {
    expect(sectionColor(0.1, 0)).toBe(0);
    expect(sectionColor(SECTION + 0.1, 0)).toBe(1);
    expect(sectionColor(-0.1, 0)).toBe(3);
    expect(sectionColor(0.1, SECTION)).toBe(3);
  });
});

describe('rings', () => {
  const ringTop = -100 - (RING.radius - RING.thickness / 2);

  it('lets the ball through a section of its own colour and stops it on another', () => {
    // Straight above the centre is the angle of minus a quarter turn: section 3 when the ring is not turned.
    const topSection = sectionColor(-SECTION, 0);
    const ring = obstacleOf({ y: -100 });

    expect(hitsObstacle(ringTop, topSection, ring)).toBe(false);
    expect(hitsObstacle(ringTop, (topSection + 1) % COLOR_COUNT, ring)).toBe(true);
  });

  it('does not touch a ball in the middle of the ring', () => {
    expect(hitsObstacle(-100, 2, obstacleOf({ y: -100 }))).toBe(false);
  });

  it('does not touch a ball far away', () => {
    expect(hitsObstacle(ringTop + 100, 2, obstacleOf({ y: -100 }))).toBe(false);
  });

  it('crashes a run when the ball meets the wrong colour', () => {
    const topSection = sectionColor(-SECTION, 0);

    const play = playWith(obstacleOf({ y: -100 }), {
      ballY: ringTop + BALL_RADIUS * 2,
      color: (topSection + 2) % COLOR_COUNT,
      velocity: -300,
    });

    const result = advance(play, 0.016, rules, alwaysZero);

    expect(result.events).toContain('crashed');
    expect(result.play.status).toBe('lost');
  });
});

describe('crosses', () => {
  it('hits only on an arm of another colour', () => {
    const cross = obstacleOf({ angle: 0, kind: 'cross', y: -100 });
    // At rotation zero the arms lie right, down, left and up, in colour order 0 to 3.
    const ballBelow = -100 + 40;

    expect(hitsObstacle(ballBelow, 1, cross)).toBe(false);
    expect(hitsObstacle(ballBelow, 0, cross)).toBe(true);
  });
});

describe('bars', () => {
  it('hits where the segment at the ball is another colour', () => {
    const bars = obstacleOf({ angle: 0, kind: 'bars', y: -100 });
    // Sliding the bars sideways moves another segment under the ball.
    const shifted = obstacleOf({ angle: -80, kind: 'bars', y: -100 });

    expect(hitsObstacle(-100, 2, bars)).toBe(false);
    expect(hitsObstacle(-100, 1, bars)).toBe(true);
    expect(hitsObstacle(-100, 2, shifted)).toBe(true);
    expect(hitsObstacle(-100, 3, shifted)).toBe(false);
  });

  it('does not touch a ball above or below the bars', () => {
    expect(hitsObstacle(-100 - 60, 0, obstacleOf({ kind: 'bars', y: -100 }))).toBe(false);
  });
});

describe('colour changers', () => {
  it('give another colour when the ball reaches them, once', () => {
    const obstacle = obstacleOf({ switcherTaken: false, switcherY: -50, y: -3000 });
    const play = playWith(obstacle, { ballY: -40, color: 1, velocity: -300 });

    const first = advance(play, 0.05, rules, alwaysZero);
    const second = advance(first.play, 0.01, rules, alwaysZero);

    expect(first.events).toContain('switched');
    expect(first.play.color).not.toBe(1);
    expect(second.events).not.toContain('switched');
    expect(second.play.color).toBe(first.play.color);
  });

  it('never repeat the colour, whatever the random number', () => {
    for (const roll of [0, 0.34, 0.67, 0.999]) {
      const obstacle = obstacleOf({ switcherTaken: false, switcherY: -50, y: -3000 });

      const result = advance(
        playWith(obstacle, { ballY: -40, color: 2, velocity: -300 }),
        0.05,
        rules,
        () => roll
      );

      expect(result.play.color).not.toBe(2);
    }
  });
});

describe('score', () => {
  it('counts an obstacle once when the ball is above it', () => {
    const obstacle = obstacleOf({ y: -100 });

    const play = playWith(obstacle, {
      ballY: -100 - RING.radius - BALL_RADIUS - 2,
      velocity: -300,
    });

    const first = advance(play, 0.001, rules, alwaysZero);
    const second = advance(first.play, 0.001, rules, alwaysZero);

    expect(first.events).toContain('passed');
    expect(first.play.score).toBe(1);
    expect(second.play.score).toBe(1);
  });
});

describe('the course', () => {
  it('keeps extending upward and forgets obstacles far below', () => {
    let play = newPlay(rules, alwaysZero);
    const firstY = play.obstacles[0]!.y;

    for (let step = 0; step < 20; step++) {
      play = advance(
        { ...play, ballY: play.ballY - 270, color: 0, velocity: 0 },
        0.001,
        rules,
        alwaysZero
      ).play;
    }

    expect(play.obstacles.some((obstacle) => obstacle.y === firstY)).toBe(false);
    expect(play.obstacles[play.obstacles.length - 1]!.y).toBeLessThan(play.cameraTop - 400);
  });

  it('is harder on higher levels', () => {
    expect(RULES.hard.turnSpeed).toBeGreaterThan(RULES.easy.turnSpeed);
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
  });
});
