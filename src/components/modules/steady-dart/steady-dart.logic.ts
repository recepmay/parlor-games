import type { Difficulty } from '@/types/game';

import { gaussian } from '@/libraries/utilities/game/random';

export const ROUND_COUNT = 3;
export const BOARD_SIZE = 100;
export const BOARD_CENTRE = BOARD_SIZE / 2;
export const RING_COUNT = 10;

/** Radius of the outermost scoring ring, in board units. */
export const BOARD_RADIUS = 45;
export const RING_WIDTH = BOARD_RADIUS / RING_COUNT;

/** Where the aim line may travel: a small margin keeps it off the frame. */
const SWEEP_MIN = 5;
const SWEEP_MAX = 95;

export interface Point {
  x: number;
  y: number;
}

/** One sweep from edge to edge and back takes this long. */
export const SWEEP_PERIOD_MS: Record<Difficulty, number> = { easy: 2200, hard: 1100, medium: 1600 };

/** Standard deviation of the CPU's miss on each axis, in board units. */
const CPU_SPREAD: Record<Difficulty, number> = { easy: 15, hard: 5, medium: 9.5 };

export type RoundWinner = 'cpu' | 'draw' | 'you';

export function cpuThrow(difficulty: Difficulty): Point {
  const spread = CPU_SPREAD[difficulty];
  const clamp = (value: number) => Math.min(SWEEP_MAX, Math.max(SWEEP_MIN, value));

  return {
    x: clamp(gaussian(BOARD_CENTRE, spread)),
    y: clamp(gaussian(BOARD_CENTRE, spread)),
  };
}

export function distanceFromCentre(point: Point): number {
  return Math.hypot(point.x - BOARD_CENTRE, point.y - BOARD_CENTRE);
}

/** 10 for the middle ring down to 0 outside the board. */
export function ringPoints(distance: number): number {
  return Math.max(0, RING_COUNT - Math.floor(distance / RING_WIDTH));
}

/** The closer dart wins. Differences under a twentieth of a unit count as equal. */
export function roundWinner(youDistance: number, cpuDistance: number): RoundWinner {
  if (Math.abs(youDistance - cpuDistance) < 0.05) return 'draw';

  return youDistance < cpuDistance ? 'you' : 'cpu';
}

/** Back-and-forth position over time: linear, so every point of the board is equally hard to hit. */
export function sweepPosition(elapsedMs: number, periodMs: number): number {
  const phase = (elapsedMs % periodMs) / periodMs;
  const travel = phase < 0.5 ? phase * 2 : 2 - phase * 2;

  return SWEEP_MIN + travel * (SWEEP_MAX - SWEEP_MIN);
}
