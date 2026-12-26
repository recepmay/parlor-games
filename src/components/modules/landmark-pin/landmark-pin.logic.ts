import type { Level } from '@/types/game';

import { type Landmark, LANDMARKS } from '@/libraries/constants/game-data/landmarks';
import { destinationPoint, type GeoPoint, haversineKm } from '@/libraries/utilities/game/geo';
import { sampleForLevel } from '@/libraries/utilities/game/levels';
import { gaussian, randomBetween } from '@/libraries/utilities/game/random';

export const ROUNDS = 5;

/** How far, on average, the CPU's pin lands from the answer. */
const CPU_SPREAD_KM: Record<Level, number> = {
  easy: 3500,
  hard: 600,
  medium: 1500,
  veryEasy: 6000,
  veryHard: 250,
};

export type RoundWinner = 'cpu' | 'draw' | 'you';

/** The CPU guesses somewhere around the answer in a random direction. */
export function cpuGuess(target: GeoPoint, difficulty: Level): GeoPoint {
  const distance = Math.abs(gaussian(0, CPU_SPREAD_KM[difficulty]));

  return destinationPoint(target, distance, randomBetween(0, Math.PI * 2));
}

export function distanceKm(first: GeoPoint, second: GeoPoint): number {
  return Math.round(haversineKm(first, second));
}

/** Very easy asks the famous sights, very hard the ones you need to know your geography for. */
export function landmarksFor(difficulty: Level): Landmark[] {
  return LANDMARKS.filter((landmark) => landmark.level === difficulty);
}

export function pickLandmarks(difficulty: Level): Landmark[] {
  return sampleForLevel(LANDMARKS, ROUNDS, difficulty, {
    keyOf: (landmark) => landmark.name,
    scope: 'landmark-pin',
  });
}

export function roundWinner(youKm: number, cpuKm: number): RoundWinner {
  if (Math.abs(youKm - cpuKm) < 1) return 'draw';

  return youKm < cpuKm ? 'you' : 'cpu';
}
