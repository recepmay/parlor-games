import type { Level } from '@/types/game';

import { circleHitsRectangle } from '@/libraries/utilities/game/collision';

export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 450;
export const GROUND_HEIGHT = 40;
export const GLIDER_X = 80;
export const GLIDER_RADIUS = 12;
export const PILLAR_WIDTH = 52;

const GRAVITY = 1100;
const LIFT_VELOCITY = -330;
const MAX_FALL_SPEED = 480;
const PILLAR_SPACING = 170;
const PILLAR_MARGIN = 50;

/** The first pillar arrives after this much distance, so the player has time to get ready. */
const FIRST_PILLAR_DISTANCE = 110;
const SPEED_GAIN_PER_POINT = 3;
const MAX_SPEED_GAIN = 60;
const GAP_SHRINK_PER_POINT = 2;

export interface Pillar {
  gapSize: number;
  gapTop: number;
  scored: boolean;
  x: number;
}

export interface Play {
  gliderY: number;
  pillars: Pillar[];
  score: number;
  /** Distance travelled since the last pillar appeared. */
  sinceSpawn: number;
  velocity: number;
}

export interface Rules {
  /** Score that counts as a win. */
  goal: number;
  /** The gap never gets smaller than this. */
  minimumGap: number;
  startGap: number;
  startSpeed: number;
}

export interface StepResult {
  crashed: boolean;
  play: Play;
}

export const RULES: Record<Level, Rules> = {
  easy: { goal: 5, minimumGap: 120, startGap: 150, startSpeed: 90 },
  hard: { goal: 15, minimumGap: 95, startGap: 115, startSpeed: 120 },
  medium: { goal: 10, minimumGap: 105, startGap: 130, startSpeed: 105 },
  veryEasy: { goal: 3, minimumGap: 135, startGap: 170, startSpeed: 78 },
  veryHard: { goal: 20, minimumGap: 90, startGap: 105, startSpeed: 132 },
};

const PLAY_HEIGHT = FIELD_HEIGHT - GROUND_HEIGHT;

export function newPlay(): Play {
  return {
    gliderY: PLAY_HEIGHT / 2,
    pillars: [],
    score: 0,
    sinceSpawn: PILLAR_SPACING - FIRST_PILLAR_DISTANCE,
    velocity: 0,
  };
}

export const lift = (play: Play): Play => ({ ...play, velocity: LIFT_VELOCITY });

/**
 * Moves the world on by `seconds`. `random` returns a number from 0 up to 1 and is a
 * parameter so that tests can choose where the gaps go.
 */
export function advance(
  play: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  const speed = pillarSpeed(rules, play.score);
  const travelled = speed * seconds;
  const velocity = Math.min(MAX_FALL_SPEED, play.velocity + GRAVITY * seconds);
  let score = play.score;

  const pillars = play.pillars
    .map((pillar) => ({ ...pillar, x: pillar.x - travelled }))
    .filter((pillar) => pillar.x + PILLAR_WIDTH > 0)
    .map((pillar) => {
      if (pillar.scored || pillar.x + PILLAR_WIDTH >= GLIDER_X - GLIDER_RADIUS) return pillar;
      score++;

      return { ...pillar, scored: true };
    });

  let sinceSpawn = play.sinceSpawn + travelled;

  if (sinceSpawn >= PILLAR_SPACING) {
    sinceSpawn -= PILLAR_SPACING;
    const size = gapSize(rules, score);
    const lowestTop = PLAY_HEIGHT - PILLAR_MARGIN - size;
    pillars.push({
      gapSize: size,
      gapTop: PILLAR_MARGIN + random() * (lowestTop - PILLAR_MARGIN),
      scored: false,
      x: FIELD_WIDTH - sinceSpawn,
    });
  }

  const next: Play = {
    gliderY: play.gliderY + velocity * seconds,
    pillars,
    score,
    sinceSpawn,
    velocity,
  };

  return { crashed: hitsAnything(next), play: next };
}

/** How tall the opening is at this score. It narrows a little with every pillar. */
export function gapSize(rules: Rules, score: number): number {
  return Math.max(rules.minimumGap, rules.startGap - score * GAP_SHRINK_PER_POINT);
}

/** Whether the glider touches the ceiling, the ground or either half of a pillar. */
export function hitsAnything(play: Play): boolean {
  if (play.gliderY - GLIDER_RADIUS <= 0 || play.gliderY + GLIDER_RADIUS >= PLAY_HEIGHT) return true;

  return play.pillars.some((pillar) => {
    const upper = { height: pillar.gapTop, width: PILLAR_WIDTH, x: pillar.x, y: 0 };
    const lowerTop = pillar.gapTop + pillar.gapSize;
    const lower = { height: PLAY_HEIGHT - lowerTop, width: PILLAR_WIDTH, x: pillar.x, y: lowerTop };

    return (
      circleHitsRectangle(GLIDER_X, play.gliderY, GLIDER_RADIUS, upper) ||
      circleHitsRectangle(GLIDER_X, play.gliderY, GLIDER_RADIUS, lower)
    );
  });
}

/** How fast the pillars scroll at this score. */
export function pillarSpeed(rules: Rules, score: number): number {
  return rules.startSpeed + Math.min(MAX_SPEED_GAIN, score * SPEED_GAIN_PER_POINT);
}
