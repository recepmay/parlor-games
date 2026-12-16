import type { Difficulty, Outcome, Side } from '@/types/game';

import { chance, randomBetween, randomInt } from '@/libraries/utilities/random';

export const HOLE_COUNT = 9;
export const DURATION_MS = 30_000;
/** Points per target. Sick moles are barely worth the tap, golden ones are the prize, bombs hurt. */
export const POINTS = { bomb: -5, golden: 10, mole: 3, sick: 1 } as const;
export const BOMB_PENALTY = -POINTS.bomb;
/** How long a hit stays on screen after it is claimed. */
export const FEEDBACK_MS = 300;

export interface Claim {
  at: number;
  by: Side;
}

export type Claims = Readonly<Record<number, Claim>>;

export interface Spawn {
  /** When it pops up, in ms since the round started. */
  at: number;
  /** When the CPU would tap it, or null if the CPU lets it pass. Fixed up front so the game is deterministic. */
  cpuAt: null | number;
  hole: number;
  id: number;
  kind: TargetKind;
  /** How long it stays up if nobody claims it. */
  life: number;
}

export type TargetKind = keyof typeof POINTS;

interface CpuProfile {
  /** Chance it mistakenly taps a bomb. */
  bombChance: number;
  /** Chance it goes for a mole. */
  moleChance: number;
  /** Reaction time range in ms. */
  reaction: readonly [number, number];
}

const CPU: Record<Difficulty, CpuProfile> = {
  easy: { bombChance: 0.2, moleChance: 0.45, reaction: [450, 850] },
  hard: { bombChance: 0.02, moleChance: 0.85, reaction: [230, 520] },
  medium: { bombChance: 0.08, moleChance: 0.65, reaction: [330, 700] },
};

/** Golden moles are gone sooner. */
const GOLDEN_LIFE = 0.85;

function pickKind(): TargetKind {
  if (chance(0.22)) return 'bomb';
  const roll = Math.random();
  return roll < 0.13 ? 'golden' : roll < 0.4 ? 'sick' : 'mole';
}

const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/** Builds the whole round up front: what appears, where, when, and what the CPU will do about it. */
export function buildSchedule(difficulty: Difficulty): Spawn[] {
  const profile = CPU[difficulty];
  const spawns: Spawn[] = [];
  // A hole is reusable only after its previous target and the hit feedback are gone.
  const freeAt = Array.from({ length: HOLE_COUNT }, () => 0);
  let time = 500;

  while (time < DURATION_MS - 1000) {
    const progress = time / DURATION_MS;
    const free = freeAt.flatMap((t, hole) => (t <= time ? [hole] : []));
    const hole = free.length > 0 ? (free[randomInt(0, free.length)] as number) : -1;
    if (hole >= 0) {
      const baseLife = lerp(1000, 700, progress);
      // No bombs, and only regular moles, at the very start, so the first taps teach what a mole looks like.
      const kind: TargetKind = spawns.length < 3 ? 'mole' : pickKind();
      const life = Math.round(baseLife * (kind === 'golden' ? GOLDEN_LIFE : 1));
      const goes = chance(kind === 'bomb' ? profile.bombChance : profile.moleChance);
      const reaction = Math.round(randomBetween(profile.reaction[0], profile.reaction[1]));
      spawns.push({
        at: time,
        cpuAt: goes && reaction < life ? time + reaction : null,
        hole,
        id: spawns.length,
        kind,
        life,
      });
      freeAt[hole] = time + life + FEEDBACK_MS + 100;
    }
    time += Math.round(lerp(720, 430, progress));
  }
  return spawns;
}

/** Up and unclaimed at `time`. */
export const isLive = (spawn: Spawn, claims: Claims, time: number): boolean =>
  claims[spawn.id] === undefined && time >= spawn.at && time < spawn.at + spawn.life;

/** The player taps a target. Too late, or beaten by the CPU's tap, changes nothing. */
export function claimByPlayer(claims: Claims, spawn: Spawn, time: number): Claims {
  if (!isLive(spawn, claims, time)) return claims;
  if (spawn.cpuAt !== null && spawn.cpuAt <= time) return claims;
  return { ...claims, [spawn.id]: { at: time, by: 'you' } };
}

/** Applies every CPU tap that is due by `time`. Returns the same object when nothing changed. */
export function claimsByCpu(claims: Claims, schedule: readonly Spawn[], time: number): Claims {
  let next: null | Record<number, Claim> = null;
  for (const spawn of schedule) {
    if (spawn.cpuAt === null || spawn.cpuAt > time || (next ?? claims)[spawn.id] !== undefined)
      continue;
    next ??= { ...claims };
    next[spawn.id] = { at: spawn.cpuAt, by: 'cpu' };
  }
  return next ?? claims;
}

export function judge(youPoints: number, cpuPoints: number): Outcome {
  return youPoints === cpuPoints ? 'draw' : youPoints > cpuPoints ? 'win' : 'lose';
}

export function tally(claims: Claims, schedule: readonly Spawn[]): Record<Side, number> {
  const score: Record<Side, number> = { cpu: 0, you: 0 };
  for (const spawn of schedule) {
    const claim = claims[spawn.id];
    if (claim) score[claim.by] += POINTS[spawn.kind];
  }
  return score;
}
