import type { Level } from '@/types/game';

import { circleHitsRectangle } from '@/libraries/utilities/game/collision';

export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 500;
export const CENTER_X = FIELD_WIDTH / 2;
export const BALL_RADIUS = 10;
export const COLOR_COUNT = 4;

/** Where the ball sits on the screen while the camera follows it upward. */
export const CAMERA_ANCHOR = 300;
export const RING = { radius: 72, thickness: 14 } as const;

export const DOUBLE_RING = {
  inner: { radius: 44, thickness: 12 },
  outer: { radius: 76, thickness: 12 },
} as const;

export const CROSS = { length: 78, thickness: 14 } as const;
export const BARS = { thickness: 16 } as const;
export const SWITCHER_RADIUS = 9;

const GRAVITY = 1100;
const JUMP_VELOCITY = -380;
const MAX_FALL_SPEED = 640;
const OBSTACLE_SPACING = 270;
const FIRST_OBSTACLE_Y = -230;

/** The colour changer sits this far below its obstacle. */
const SWITCHER_OFFSET = 130;
const GENERATE_AHEAD = 700;
const DISCARD_BELOW = 300;

/** Obstacles further than this from the ball are not checked for collisions. */
const COLLISION_REACH = 140;
const FULL_TURN = Math.PI * 2;
const SECTION_ANGLE = FULL_TURN / COLOR_COUNT;
const BARS_SPEED = 90;
const BARS_SPEED_GAIN = 2;
const TURN_SPEED_GAIN = 0.05;
const MAX_TURN_SPEED_GAIN = 1;

export type Event = 'crashed' | 'fell' | 'passed' | 'switched';

export interface Obstacle {
  /** Rotation in radians, or the sideways offset in pixels for bars. */
  angle: number;
  /** +1 or -1: which way it turns. */
  direction: -1 | 1;
  kind: ObstacleKind;
  passed: boolean;
  /** Radians per second, or pixels per second for bars. */
  speed: number;
  switcherTaken: boolean;
  /** Height of the colour changer that comes with this obstacle, in world coordinates. */
  switcherY: number;
  /** Centre of the obstacle in world coordinates. Up is negative. */
  y: number;
}

export type ObstacleKind = 'bars' | 'cross' | 'double-ring' | 'ring';

export interface Play {
  ballY: number;
  cameraTop: number;
  color: number;
  /** How many obstacles have been made so far. It decides which kinds may appear next. */
  createdCount: number;
  obstacles: Obstacle[];
  score: number;
  status: 'lost' | 'playing';
  velocity: number;
}

export interface Rules {
  goal: number;
  /** Turning speed of the first obstacles, in radians per second. */
  turnSpeed: number;
}

export interface StepResult {
  events: Event[];
  play: Play;
}

export const RULES: Record<Level, Rules> = {
  easy: { goal: 5, turnSpeed: 1.1 },
  hard: { goal: 15, turnSpeed: 1.9 },
  medium: { goal: 10, turnSpeed: 1.5 },
  veryEasy: { goal: 3, turnSpeed: 0.8 },
  veryHard: { goal: 20, turnSpeed: 2.2 },
};

const modulo = (value: number, divisor: number) => ((value % divisor) + divisor) % divisor;

/** Which kinds of obstacle may appear at this position in the course. New ones arrive as the course goes on. */
export function kindsAt(index: number): ObstacleKind[] {
  if (index < 2) return ['ring'];
  if (index < 4) return ['ring', 'cross'];
  if (index < 6) return ['ring', 'cross', 'bars'];

  return ['ring', 'cross', 'bars', 'double-ring'];
}

export function newPlay(rules: Rules, random: () => number = Math.random): Play {
  return extend(
    {
      ballY: 0,
      cameraTop: -CAMERA_ANCHOR,
      color: Math.floor(random() * COLOR_COUNT),
      createdCount: 0,
      obstacles: [],
      score: 0,
      status: 'playing',
      velocity: 0,
    },
    rules,
    random
  );
}

function createObstacle(index: number, y: number, rules: Rules, random: () => number): Obstacle {
  const kinds = kindsAt(index);
  const kind = kinds[Math.floor(random() * kinds.length)] as ObstacleKind;

  const speed =
    kind === 'bars'
      ? BARS_SPEED + index * BARS_SPEED_GAIN
      : rules.turnSpeed + Math.min(MAX_TURN_SPEED_GAIN, index * TURN_SPEED_GAIN);

  return {
    angle: random() * FULL_TURN,
    direction: random() < 0.5 ? 1 : -1,
    kind,
    passed: false,
    speed,
    switcherTaken: false,
    switcherY: y + SWITCHER_OFFSET,
    y,
  };
}

/** Adds obstacles above the camera until the course reaches far enough ahead. */
function extend(play: Play, rules: Rules, random: () => number): Play {
  const obstacles = [...play.obstacles];
  let createdCount = play.createdCount;
  let y =
    obstacles.length > 0
      ? (obstacles[obstacles.length - 1] as Obstacle).y - OBSTACLE_SPACING
      : FIRST_OBSTACLE_Y;

  while (y > play.cameraTop - GENERATE_AHEAD) {
    obstacles.push(createObstacle(createdCount, y, rules, random));
    createdCount++;
    y -= OBSTACLE_SPACING;
  }

  return { ...play, createdCount, obstacles };
}

export const jump = (play: Play): Play =>
  play.status === 'playing' ? { ...play, velocity: JUMP_VELOCITY } : play;

/** The colour index of the section of a four-part ring at a given angle, once the ring has turned. */
export const sectionColor = (pointAngle: number, turned: number) =>
  Math.floor(modulo(pointAngle - turned, FULL_TURN) / SECTION_ANGLE) % COLOR_COUNT;

/**
 * Moves the world on by `seconds`. `random` (0 up to 1) picks new obstacles and the colour
 * after a changer, and is a parameter so that tests can choose.
 */
export function advance(
  play: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  if (play.status !== 'playing') return { events: [], play };
  const events: Event[] = [];
  const velocity = Math.min(MAX_FALL_SPEED, play.velocity + GRAVITY * seconds);
  const ballY = play.ballY + velocity * seconds;
  const cameraTop = Math.min(play.cameraTop, ballY - CAMERA_ANCHOR);

  let color = play.color;
  let score = play.score;

  const obstacles = play.obstacles.map((obstacle) => {
    let updated: Obstacle = {
      ...obstacle,
      angle: obstacle.angle + obstacle.direction * obstacle.speed * seconds,
    };

    if (!updated.switcherTaken && ballY <= updated.switcherY) {
      // The new colour is always a different one.
      color = (color + 1 + Math.floor(random() * (COLOR_COUNT - 1))) % COLOR_COUNT;
      updated = { ...updated, switcherTaken: true };
      events.push('switched');
    }

    if (!updated.passed && ballY < updated.y - clearanceOf(updated)) {
      updated = { ...updated, passed: true };
      score++;
      events.push('passed');
    }

    return updated;
  });

  const moved: Play = { ...play, ballY, cameraTop, color, obstacles, score, velocity };

  const crashed = obstacles.some(
    (obstacle) =>
      Math.abs(obstacle.y - ballY) < COLLISION_REACH && hitsObstacle(ballY, color, obstacle)
  );

  const fell = ballY - cameraTop > FIELD_HEIGHT + BALL_RADIUS;

  if (crashed || fell) {
    events.push(crashed ? 'crashed' : 'fell');

    return { events, play: { ...moved, status: 'lost' } };
  }

  const kept = obstacles.filter(
    (obstacle) => obstacle.y < cameraTop + FIELD_HEIGHT + DISCARD_BELOW
  );

  return { events, play: extend({ ...moved, obstacles: kept }, rules, random) };
}

/** Whether the ball touches a part of this obstacle that is not its own colour. */
export function hitsObstacle(ballY: number, color: number, obstacle: Obstacle): boolean {
  switch (obstacle.kind) {
    case 'bars':
      return hitsBars(ballY, color, obstacle);
    case 'cross':
      return hitsCross(ballY, color, obstacle);
    case 'double-ring':
      return (
        hitsRing(
          ballY,
          color,
          obstacle.y,
          obstacle.angle,
          DOUBLE_RING.outer.radius,
          DOUBLE_RING.outer.thickness
        ) ||
        // The inner ring turns the other way.
        hitsRing(
          ballY,
          color,
          obstacle.y,
          -obstacle.angle,
          DOUBLE_RING.inner.radius,
          DOUBLE_RING.inner.thickness
        )
      );
    case 'ring':
      return hitsRing(ballY, color, obstacle.y, obstacle.angle, RING.radius, RING.thickness);
  }
}

/** How far above its centre the ball must be before the obstacle counts as passed. */
function clearanceOf(obstacle: Obstacle): number {
  switch (obstacle.kind) {
    case 'bars':
      return BARS.thickness / 2 + BALL_RADIUS;
    case 'cross':
      return CROSS.length + BALL_RADIUS;
    case 'double-ring':
      return DOUBLE_RING.outer.radius + BALL_RADIUS;
    case 'ring':
      return RING.radius + BALL_RADIUS;
  }
}

function hitsBars(ballY: number, color: number, obstacle: Obstacle) {
  if (Math.abs(ballY - obstacle.y) >= BARS.thickness / 2 + BALL_RADIUS) return false;

  const segment = Math.floor(
    modulo(CENTER_X - obstacle.angle, FIELD_WIDTH) / (FIELD_WIDTH / COLOR_COUNT)
  );

  return segment !== color;
}

function hitsCross(ballY: number, color: number, obstacle: Obstacle) {
  const offsetY = ballY - obstacle.y;

  for (let arm = 0; arm < COLOR_COUNT; arm++) {
    const turn = obstacle.angle + arm * SECTION_ANGLE;
    // The ball seen from the arm itself, where the arm lies along the positive horizontal axis.
    const alongArm = Math.sin(turn) * offsetY;
    const acrossArm = Math.cos(turn) * offsetY;

    const touching = circleHitsRectangle(alongArm, acrossArm, BALL_RADIUS, {
      height: CROSS.thickness,
      width: CROSS.length,
      x: 0,
      y: -CROSS.thickness / 2,
    });

    if (touching && arm !== color) return true;
  }

  return false;
}

/** The ball is always in the middle column, so its offset from a centred obstacle is only vertical. */
function hitsRing(
  ballY: number,
  color: number,
  centerY: number,
  turned: number,
  radius: number,
  thickness: number
) {
  const offsetY = ballY - centerY;
  const middleRadius = radius - thickness / 2;
  if (Math.abs(Math.abs(offsetY) - middleRadius) >= thickness / 2 + BALL_RADIUS) return false;

  return sectionColor(Math.atan2(offsetY, 0), turned) !== color;
}
