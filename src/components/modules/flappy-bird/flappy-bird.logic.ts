import type { Level } from '@/types/game';

import { circleHitsRectangle } from '@/libraries/utilities/collision';

export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 450;
export const GROUND_HEIGHT = 40;
export const BIRD_X = 80;
export const BIRD_RADIUS = 12;
export const PIPE_WIDTH = 52;

const GRAVITY = 1100;
const FLAP_VELOCITY = -330;
const MAX_FALL_SPEED = 480;
const PIPE_SPACING = 170;
const PIPE_MARGIN = 50;
/** The first pipe arrives after this much distance, so the player has time to get ready. */
const FIRST_PIPE_DISTANCE = 110;
const SPEED_GAIN_PER_POINT = 3;
const MAX_SPEED_GAIN = 60;
const GAP_SHRINK_PER_POINT = 2;

export interface Pipe {
  gapSize: number;
  gapTop: number;
  scored: boolean;
  x: number;
}

export interface Play {
  birdY: number;
  pipes: Pipe[];
  score: number;
  /** Distance travelled since the last pipe appeared. */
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
    birdY: PLAY_HEIGHT / 2,
    pipes: [],
    score: 0,
    sinceSpawn: PIPE_SPACING - FIRST_PIPE_DISTANCE,
    velocity: 0,
  };
}

export const flap = (play: Play): Play => ({ ...play, velocity: FLAP_VELOCITY });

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
  const speed = pipeSpeed(rules, play.score);
  const travelled = speed * seconds;
  const velocity = Math.min(MAX_FALL_SPEED, play.velocity + GRAVITY * seconds);
  let score = play.score;

  const pipes = play.pipes
    .map((pipe) => ({ ...pipe, x: pipe.x - travelled }))
    .filter((pipe) => pipe.x + PIPE_WIDTH > 0)
    .map((pipe) => {
      if (pipe.scored || pipe.x + PIPE_WIDTH >= BIRD_X - BIRD_RADIUS) return pipe;
      score++;
      return { ...pipe, scored: true };
    });

  let sinceSpawn = play.sinceSpawn + travelled;
  if (sinceSpawn >= PIPE_SPACING) {
    sinceSpawn -= PIPE_SPACING;
    const size = gapSize(rules, score);
    const lowestTop = PLAY_HEIGHT - PIPE_MARGIN - size;
    pipes.push({
      gapSize: size,
      gapTop: PIPE_MARGIN + random() * (lowestTop - PIPE_MARGIN),
      scored: false,
      x: FIELD_WIDTH - sinceSpawn,
    });
  }

  const next: Play = {
    birdY: play.birdY + velocity * seconds,
    pipes,
    score,
    sinceSpawn,
    velocity,
  };
  return { crashed: hitsAnything(next), play: next };
}

/** How tall the opening is at this score. It narrows a little with every pipe. */
export function gapSize(rules: Rules, score: number): number {
  return Math.max(rules.minimumGap, rules.startGap - score * GAP_SHRINK_PER_POINT);
}

/** Whether the bird touches the ceiling, the ground or either half of a pipe. */
export function hitsAnything(play: Play): boolean {
  if (play.birdY - BIRD_RADIUS <= 0 || play.birdY + BIRD_RADIUS >= PLAY_HEIGHT) return true;
  return play.pipes.some((pipe) => {
    const upper = { height: pipe.gapTop, width: PIPE_WIDTH, x: pipe.x, y: 0 };
    const lowerTop = pipe.gapTop + pipe.gapSize;
    const lower = { height: PLAY_HEIGHT - lowerTop, width: PIPE_WIDTH, x: pipe.x, y: lowerTop };
    return (
      circleHitsRectangle(BIRD_X, play.birdY, BIRD_RADIUS, upper) ||
      circleHitsRectangle(BIRD_X, play.birdY, BIRD_RADIUS, lower)
    );
  });
}

/** How fast the pipes scroll at this score. */
export function pipeSpeed(rules: Rules, score: number): number {
  return rules.startSpeed + Math.min(MAX_SPEED_GAIN, score * SPEED_GAIN_PER_POINT);
}
