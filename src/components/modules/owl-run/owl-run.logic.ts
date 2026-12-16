import type { Difficulty } from '@/types/game';

import { randomBetween } from '@/libraries/utilities/random';

export type OwlPhase = 'sleeping' | 'warning' | 'watching';

export interface OwlState {
  /** ms this phase will last. */
  duration: number;
  /** ms spent in the current phase. */
  elapsed: number;
  phase: OwlPhase;
}

/** How long the owl's eyes are half open before it looks. A fair tell, shorter on harder levels. */
export const WARNING_MS: Record<Difficulty, number> = { easy: 1000, hard: 550, medium: 750 };
/** Forgiveness after the eyes snap open, so network-free input lag never feels unfair. */
export const GRACE_MS = 150;
/** Seconds of continuous running needed to cross the track. */
export const RUN_SECONDS = 11;
/** Penalty for being caught: back to the start and frozen for this long. */
export const CAUGHT_FREEZE_MS = 1100;

export function phaseDuration(phase: OwlPhase, difficulty: Difficulty): number {
  if (phase === 'warning') return WARNING_MS[difficulty];
  if (phase === 'sleeping') return randomBetween(1600, 3600);
  return randomBetween(1200, 2400);
}

export const initialOwl = (difficulty: Difficulty): OwlState => ({
  duration: phaseDuration('sleeping', difficulty),
  elapsed: 0,
  phase: 'sleeping',
});

const NEXT: Record<OwlPhase, OwlPhase> = {
  sleeping: 'warning',
  warning: 'watching',
  watching: 'sleeping',
};

/** Advances the owl by `dtMs`, rolling over into following phases when one finishes. */
export function stepOwl(state: OwlState, dtMs: number, difficulty: Difficulty): OwlState {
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
export const isCaught = (owl: OwlState, moving: boolean): boolean =>
  moving && owl.phase === 'watching' && owl.elapsed > GRACE_MS;

/** CPU reaction time to the warning, and the chance it misses the tell completely. */
export const CPU_REACTION: Record<
  Difficulty,
  { meanMs: number; missChance: number; spreadMs: number }
> = {
  easy: { meanMs: 560, missChance: 0.25, spreadMs: 220 },
  hard: { meanMs: 190, missChance: 0.02, spreadMs: 60 },
  medium: { meanMs: 340, missChance: 0.08, spreadMs: 120 },
};
