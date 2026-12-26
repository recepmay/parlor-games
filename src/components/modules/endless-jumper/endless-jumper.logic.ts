import type { Level } from '@/types/game';

import { clamp } from '@/libraries/utilities/game/collision';
import { drawFromSeed } from '@/libraries/utilities/game/seeded-random';

export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 480;
export const PLAYER = { height: 26, width: 26 } as const;
export const PLATFORM_HEIGHT = 12;

/** Pixels of climbing that make one point. */
export const PIXELS_PER_POINT = 10;

export const GRAVITY = 1100;

/** The upward speed of every bounce. It lifts the player to about 140 pixels. */
export const BOUNCE_SPEED = 560;
const SIDEWAYS_SPEED = 250;
const MOVING_PLATFORM_SPEED = 70;

/** How far above the top of the screen platforms are made ahead of time. */
const GENERATION_MARGIN = 120;

/** Climbing that is needed for the harder platforms to reach their full share. */
const FULL_DIFFICULTY_CLIMB = 3000;
const FOOT_WIDTH = 18;
const CAMERA_LEAD = 0.4;
const GROUND_Y = FIELD_HEIGHT - 40;
const MINIMUM_GAP = 50;

export type Direction = -1 | 0 | 1;

export interface Platform {
  /** The way a moving platform goes. */
  direction: -1 | 1;
  id: number;
  kind: PlatformKind;
  width: number;
  /** The left edge. */
  x: number;
  /** The top surface. */
  y: number;
}

export type PlatformKind = 'crumbling' | 'moving' | 'still';

export interface Play {
  /** The y position of the top of the screen. It only ever goes up. */
  cameraY: number;
  elapsedSeconds: number;
  /** The most points reached so far. */
  height: number;
  nextId: number;
  platforms: Platform[];
  /** The middle of the player. */
  playerX: number;
  /** The middle of the player. */
  playerY: number;
  seed: number;
  /** The y position of the highest platform made so far. */
  topPlatformY: number;
  /** Downward speed. A bounce makes it negative. */
  velocityY: number;
}

export interface Rules {
  crumblingChance: number;
  goal: number;
  maximumGapEnd: number;
  maximumGapStart: number;
  movingChance: number;
  platformWidth: number;
}

export interface Step {
  /** The player bounced on a platform in this step. */
  bounced: boolean;
  isOver: boolean;
  play: Play;
}

export const RULES: Record<Level, Rules> = {
  easy: {
    crumblingChance: 0.15,
    goal: 100,
    maximumGapEnd: 115,
    maximumGapStart: 85,
    movingChance: 0.2,
    platformWidth: 70,
  },
  hard: {
    crumblingChance: 0.35,
    goal: 350,
    maximumGapEnd: 130,
    maximumGapStart: 95,
    movingChance: 0.4,
    platformWidth: 54,
  },
  medium: {
    crumblingChance: 0.25,
    goal: 200,
    maximumGapEnd: 125,
    maximumGapStart: 90,
    movingChance: 0.3,
    platformWidth: 62,
  },
  veryEasy: {
    crumblingChance: 0.05,
    goal: 50,
    maximumGapEnd: 100,
    maximumGapStart: 75,
    movingChance: 0.1,
    platformWidth: 82,
  },
  veryHard: {
    crumblingChance: 0.42,
    goal: 500,
    maximumGapEnd: 134,
    maximumGapStart: 100,
    movingChance: 0.45,
    platformWidth: 48,
  },
};

/** Moves the game on by a short time. `direction` is the held key: left, none or right. */
export function advance(play: Play, seconds: number, rules: Rules, direction: Direction): Step {
  const platforms = play.platforms.map((platform) => movePlatform(platform, seconds));
  const previousFeet = feetOf(play);
  const velocityY = play.velocityY + GRAVITY * seconds;
  const playerY = play.playerY + velocityY * seconds;
  const playerX = wrap(play.playerX + direction * SIDEWAYS_SPEED * seconds);
  const feet = playerY + PLAYER.height / 2;

  let bounced = false;
  let nextVelocity = velocityY;
  let remaining = platforms;

  if (velocityY > 0) {
    const landedOn = platforms.find((platform) => isLanding(platform, playerX, previousFeet, feet));

    if (landedOn) {
      bounced = true;
      nextVelocity = -BOUNCE_SPEED;
      // A crumbling platform breaks as soon as it has been used.
      if (landedOn.kind === 'crumbling')
        remaining = platforms.filter((platform) => platform.id !== landedOn.id);
    }
  }

  const cameraY = Math.min(play.cameraY, playerY - FIELD_HEIGHT * CAMERA_LEAD);
  const climbed = climbedPixels(playerY);

  const next = fillPlatforms(
    {
      ...play,
      cameraY,
      elapsedSeconds: play.elapsedSeconds + seconds,
      height: Math.max(play.height, Math.floor(climbed / PIXELS_PER_POINT)),
      platforms: remaining.filter(
        (platform) => platform.y < cameraY + FIELD_HEIGHT + PLATFORM_HEIGHT * 4
      ),
      playerX,
      playerY,
      velocityY: nextVelocity,
    },
    rules
  );

  return { bounced, isOver: playerY - PLAYER.height / 2 > cameraY + FIELD_HEIGHT, play: next };
}

/** Pixels climbed from the starting platform to a y position. */
export function climbedPixels(playerY: number): number {
  return Math.max(0, GROUND_Y - PLAYER.height / 2 - playerY);
}

/** How much of the full difficulty applies after climbing this far, from 0 to 1. */
export function difficultyAt(climbedPixels: number): number {
  return clamp(climbedPixels / FULL_DIFFICULTY_CLIMB, 0, 1);
}

/** The player's feet. */
export function feetOf(play: Play): number {
  return play.playerY + PLAYER.height / 2;
}

/** The biggest vertical gap between two platforms at a height. It grows as the player climbs. */
export function maximumGapAt(rules: Rules, climbedPixels: number): number {
  const ramp = difficultyAt(climbedPixels);

  return rules.maximumGapStart + (rules.maximumGapEnd - rules.maximumGapStart) * ramp;
}

export function newPlay(seed: number, rules: Rules): Play {
  const ground: Platform = {
    direction: 1,
    id: 0,
    kind: 'still',
    width: FIELD_WIDTH,
    x: 0,
    y: GROUND_Y,
  };

  return fillPlatforms(
    {
      cameraY: 0,
      elapsedSeconds: 0,
      height: 0,
      nextId: 1,
      platforms: [ground],
      playerX: FIELD_WIDTH / 2,
      playerY: GROUND_Y - PLAYER.height / 2,
      seed,
      topPlatformY: GROUND_Y,
      velocityY: -BOUNCE_SPEED,
    },
    rules
  );
}

function addPlatform(play: Play, rules: Rules): Play {
  const climbed = climbedPixels(play.topPlatformY);
  const ramp = difficultyAt(climbed);
  const gapDraw = drawFromSeed(play.seed);
  const columnDraw = drawFromSeed(gapDraw.nextSeed);
  const kindDraw = drawFromSeed(columnDraw.nextSeed);
  const directionDraw = drawFromSeed(kindDraw.nextSeed);

  const gap = MINIMUM_GAP + gapDraw.value * (maximumGapAt(rules, climbed) - MINIMUM_GAP);
  const movingShare = rules.movingChance * ramp;
  const crumblingShare = rules.crumblingChance * ramp;

  const kind: PlatformKind =
    kindDraw.value < movingShare
      ? 'moving'
      : kindDraw.value < movingShare + crumblingShare
        ? 'crumbling'
        : 'still';

  const platform: Platform = {
    direction: directionDraw.value < 0.5 ? -1 : 1,
    id: play.nextId,
    kind,
    width: rules.platformWidth,
    x: columnDraw.value * (FIELD_WIDTH - rules.platformWidth),
    y: play.topPlatformY - gap,
  };

  return {
    ...play,
    nextId: play.nextId + 1,
    platforms: [...play.platforms, platform],
    seed: directionDraw.nextSeed,
    topPlatformY: platform.y,
  };
}

/** Adds platforms above the screen until there are enough for what the player can see. */
function fillPlatforms(play: Play, rules: Rules): Play {
  let current = play;

  while (current.topPlatformY > current.cameraY - GENERATION_MARGIN) {
    current = addPlatform(current, rules);
  }

  return current;
}

/** Whether a falling player's feet crossed the top of a platform in this step. */
function isLanding(
  platform: Platform,
  playerX: number,
  previousFeet: number,
  feet: number
): boolean {
  const left = playerX - FOOT_WIDTH / 2;
  const right = playerX + FOOT_WIDTH / 2;
  const overlapsSideways = right > platform.x && left < platform.x + platform.width;

  return overlapsSideways && previousFeet <= platform.y && feet >= platform.y;
}

function movePlatform(platform: Platform, seconds: number): Platform {
  if (platform.kind !== 'moving') return platform;
  const travel = platform.direction * MOVING_PLATFORM_SPEED * seconds;
  const x = platform.x + travel;
  const farthest = FIELD_WIDTH - platform.width;
  if (x <= 0) return { ...platform, direction: 1, x: 0 };
  if (x >= farthest) return { ...platform, direction: -1, x: farthest };

  return { ...platform, x };
}

/** A player who leaves one side comes in on the other. */
function wrap(playerX: number): number {
  if (playerX < 0) return playerX + FIELD_WIDTH;
  if (playerX > FIELD_WIDTH) return playerX - FIELD_WIDTH;

  return playerX;
}
