import type { Difficulty } from '@/types/game';

import { type Landmark, LANDMARKS } from '@/libraries/constants/landmarks';
import { destinationPoint, type GeoPoint, haversineKm } from '@/libraries/utilities/geo';
import { gaussian, randomBetween, sample } from '@/libraries/utilities/random';

export const ROUNDS = 5;

/** How far, on average, the CPU's pin lands from the answer. */
const CPU_SPREAD_KM: Record<Difficulty, number> = {
  easy: 3500,
  hard: 600,
  medium: 1500,
};

export type RoundWinner = 'cpu' | 'draw' | 'you';

/** The CPU guesses somewhere around the answer in a random direction. */
export function cpuGuess(target: GeoPoint, difficulty: Difficulty): GeoPoint {
  const distance = Math.abs(gaussian(0, CPU_SPREAD_KM[difficulty]));
  return destinationPoint(target, distance, randomBetween(0, Math.PI * 2));
}

export function distanceKm(first: GeoPoint, second: GeoPoint): number {
  return Math.round(haversineKm(first, second));
}

/** Easy asks the famous sights, hard the ones you need to know your geography for. */
export function landmarksFor(difficulty: Difficulty): Landmark[] {
  const levels: Record<Difficulty, Landmark['level'][]> = {
    easy: ['easy'],
    hard: ['medium', 'hard'],
    medium: ['easy', 'medium'],
  };
  return LANDMARKS.filter((landmark) => levels[difficulty].includes(landmark.level));
}

export function pickLandmarks(difficulty: Difficulty): Landmark[] {
  return sample(landmarksFor(difficulty), ROUNDS);
}

export function roundWinner(youKm: number, cpuKm: number): RoundWinner {
  if (Math.abs(youKm - cpuKm) < 1) return 'draw';
  return youKm < cpuKm ? 'you' : 'cpu';
}
