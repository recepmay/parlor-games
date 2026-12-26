import type { Difficulty } from '@/types/game';

import { randomBetween } from '@/libraries/utilities/game/random';

export type DragonPhase = 'sleeping' | 'warning' | 'watching';

export interface DragonState {
  /** ms this phase will last. */
  duration: number;
  /** ms spent in the current phase. */
  elapsed: number;
  phase: DragonPhase;
}

/** How long the dragon's eyes are half open before it looks. A fair tell, shorter on harder levels. */
export const WARNING_MS: Record<Difficulty, number> = { easy: 1000, hard: 550, medium: 750 };

/** Forgiveness after the eyes snap open, so network-free input lag never feels unfair. */
export const GRACE_MS = 150;

/** Seconds of continuous running needed to cross the track. */
export const RUN_SECONDS = 11;

/** Penalty for being caught: back to the start and frozen for this long. */
export const CAUGHT_FREEZE_MS = 1100;

function phaseDuration(phase: DragonPhase, difficulty: Difficulty): number {
  if (phase === 'warning') return WARNING_MS[difficulty];
  if (phase === 'sleeping') return randomBetween(1600, 3600);

  return randomBetween(1200, 2400);
}

export const initialDragon = (difficulty: Difficulty): DragonState => ({
  duration: phaseDuration('sleeping', difficulty),
  elapsed: 0,
  phase: 'sleeping',
});

const NEXT: Record<DragonPhase, DragonPhase> = {
  sleeping: 'warning',
  warning: 'watching',
  watching: 'sleeping',
};

/** Advances the dragon by `dtMs`, rolling over into following phases when one finishes. */
export function stepDragon(state: DragonState, dtMs: number, difficulty: Difficulty): DragonState {
  let { duration, elapsed, phase } = state;
  elapsed += dtMs;

  while (elapsed >= duration) {
    elapsed -= duration;
    phase = NEXT[phase];
    duration = phaseDuration(phase, difficulty);
  }

  return { duration, elapsed, phase };
}

/** A runner is caught if it moves while the eyes are open (after the short grace period). */
export const isCaught = (dragon: DragonState, moving: boolean): boolean =>
  moving && dragon.phase === 'watching' && dragon.elapsed > GRACE_MS;

/** CPU reaction time to the warning, and the chance it misses the tell completely. */
export const CPU_REACTION: Record<
  Difficulty,
  { meanMs: number; missChance: number; spreadMs: number }
> = {
  easy: { meanMs: 560, missChance: 0.25, spreadMs: 220 },
  hard: { meanMs: 190, missChance: 0.02, spreadMs: 60 },
  medium: { meanMs: 340, missChance: 0.08, spreadMs: 120 },
};
