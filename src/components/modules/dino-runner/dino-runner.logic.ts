import type { Level } from '@/types/game';

import { type Rectangle, rectanglesOverlap } from '@/libraries/utilities/collision';

export const FIELD_WIDTH = 480;
export const FIELD_HEIGHT = 240;
export const GROUND_Y = 200;
export const DINO_X = 60;
export const STANDING = { height: 34, width: 28 } as const;
export const DUCKING = { height: 20, width: 38 } as const;

const JUMP_VELOCITY = 620;
const GRAVITY = 1900;
const DISTANCE_PER_POINT = 10;
const SPEED_GAIN_PER_POINT = 0.35;
const MAX_SPEED_GAIN = 220;
/** How far the hitbox is pulled in from the drawing, so a near miss feels fair. */
const HITBOX_INSET = 4;
const FIRST_OBSTACLE_DISTANCE = 420;
/** Flying obstacles only appear once the score passes this. */
const BIRDS_FROM_SCORE = 120;

export interface Obstacle {
  /** Distance of the bottom edge above the ground. */
  bottom: number;
  height: number;
  kind: ObstacleKind;
  width: number;
  x: number;
}

export type ObstacleKind =
  'bird-high' | 'bird-low' | 'cactus-group' | 'cactus-large' | 'cactus-small';

export interface Play {
  distance: number;
  ducking: boolean;
  /** Height of the dino's feet above the ground. */
  height: number;
  /** Distance still to travel before the next obstacle appears. */
  nextSpawn: number;
  obstacles: Obstacle[];
  /** Upward speed. Negative while falling. */
  velocity: number;
}

export interface Rules {
  goal: number;
  startSpeed: number;
}

export interface StepResult {
  crashed: boolean;
  play: Play;
}

export const RULES: Record<Level, Rules> = {
  easy: { goal: 300, startSpeed: 220 },
  hard: { goal: 900, startSpeed: 290 },
  medium: { goal: 600, startSpeed: 255 },
  veryEasy: { goal: 150, startSpeed: 195 },
  veryHard: { goal: 1300, startSpeed: 320 },
};

const SHAPES: Record<ObstacleKind, Pick<Obstacle, 'bottom' | 'height' | 'width'>> = {
  // A bird at this height clears a ducking dino (20 tall) but hits a standing one (34 tall).
  'bird-high': { bottom: 24, height: 22, width: 34 },
  // A bird at this height is a body-height obstacle that must be jumped.
  'bird-low': { bottom: 8, height: 22, width: 34 },
  'cactus-group': { bottom: 0, height: 34, width: 50 },
  'cactus-large': { bottom: 0, height: 48, width: 22 },
  'cactus-small': { bottom: 0, height: 30, width: 16 },
};

export const newPlay = (): Play => ({
  distance: 0,
  ducking: false,
  height: 0,
  nextSpawn: FIRST_OBSTACLE_DISTANCE,
  obstacles: [],
  velocity: 0,
});

export const scoreOf = (play: Play) => Math.floor(play.distance / DISTANCE_PER_POINT);

export const isGrounded = (play: Play) => play.height === 0 && play.velocity === 0;

export function runSpeed(rules: Rules, score: number): number {
  return rules.startSpeed + Math.min(MAX_SPEED_GAIN, score * SPEED_GAIN_PER_POINT);
}

/** Jumps if the dino is standing on the ground. A jump in mid-air does nothing. */
export const jump = (play: Play): Play =>
  isGrounded(play) ? { ...play, ducking: false, velocity: JUMP_VELOCITY } : play;

export const setDucking = (play: Play, ducking: boolean): Play => ({
  ...play,
  ducking: ducking && isGrounded(play),
});

/**
 * Moves the world on by `seconds`. `random` returns a number from 0 up to 1 and is a
 * parameter so that tests can choose which obstacles appear.
 */
export function advance(
  play: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  const speed = runSpeed(rules, scoreOf(play));
  const travelled = speed * seconds;

  let velocity = play.velocity;
  let height = play.height;
  if (height > 0 || velocity > 0) {
    velocity -= GRAVITY * seconds;
    height += velocity * seconds;
    if (height <= 0) {
      height = 0;
      velocity = 0;
    }
  }

  const obstacles = play.obstacles
    .map((obstacle) => ({ ...obstacle, x: obstacle.x - travelled }))
    .filter((obstacle) => obstacle.x + obstacle.width > 0);

  let nextSpawn = play.nextSpawn - travelled;
  const distance = play.distance + travelled;
  if (nextSpawn <= 0) {
    const kinds = availableKinds(Math.floor(distance / DISTANCE_PER_POINT));
    const kind = kinds[Math.floor(random() * kinds.length)] as ObstacleKind;
    obstacles.push(createObstacle(kind, FIELD_WIDTH - nextSpawn));
    // The gap grows with speed so there is always time to land and jump again.
    nextSpawn += speed * (0.85 + random() * 0.9) + SHAPES[kind].width;
  }

  const next: Play = {
    distance,
    ducking: play.ducking && height === 0,
    height,
    nextSpawn,
    obstacles,
    velocity,
  };
  return { crashed: hitsObstacle(next), play: next };
}

/** The obstacle kinds that can appear at this score. */
export function availableKinds(score: number): ObstacleKind[] {
  const cacti: ObstacleKind[] = ['cactus-small', 'cactus-large', 'cactus-group'];
  return score >= BIRDS_FROM_SCORE ? [...cacti, 'bird-low', 'bird-high'] : cacti;
}

export function createObstacle(kind: ObstacleKind, x: number): Obstacle {
  return { ...SHAPES[kind], kind, x };
}

/** The box the dino occupies, with the forgiving inset applied. */
export function dinoHitbox(play: Play): Rectangle {
  const size = play.ducking ? DUCKING : STANDING;
  return {
    height: size.height - HITBOX_INSET * 2,
    width: size.width - HITBOX_INSET * 2,
    x: DINO_X + HITBOX_INSET,
    y: GROUND_Y - play.height - size.height + HITBOX_INSET,
  };
}

export function hitsObstacle(play: Play): boolean {
  const dino = dinoHitbox(play);
  return play.obstacles.some((obstacle) => rectanglesOverlap(dino, obstacleHitbox(obstacle)));
}

export function obstacleHitbox(obstacle: Obstacle): Rectangle {
  return {
    height: obstacle.height - HITBOX_INSET,
    width: obstacle.width - HITBOX_INSET,
    x: obstacle.x + HITBOX_INSET / 2,
    y: GROUND_Y - obstacle.bottom - obstacle.height + HITBOX_INSET / 2,
  };
}
