import type { Difficulty } from '@/types/game';

import { gaussian, randomBetween } from '@/libraries/utilities/game/random';

export const ARENA_CENTRE = 50;
export const ARENA_RADIUS = 44;
export const DISC_RADIUS = 6;
export const MAX_PULL = 25;
export const ROUNDS_TO_WIN = 2;

/** Speed in field units per millisecond for each unit of pull. */
const POWER = 0.0052;

/** Exponential slow-down per millisecond: a full-power shot glides about 85 units. */
const FRICTION_PER_MS = 0.0015;
const BOUNCE = 0.92;
const SETTLED_SPEED = 0.002;

export interface Disc {
  velocityX: number;
  velocityY: number;
  x: number;
  y: number;
}

export interface Discs {
  cpu: Disc;
  you: Disc;
}

export type Side = 'cpu' | 'you';

/** Whether the disc's centre has slid past the edge of the ring. */
export function isOffRing(disc: Disc): boolean {
  return Math.hypot(disc.x - ARENA_CENTRE, disc.y - ARENA_CENTRE) > ARENA_RADIUS;
}

export function isSettled(discs: Discs): boolean {
  return speedOf(discs.you) < SETTLED_SPEED && speedOf(discs.cpu) < SETTLED_SPEED;
}

/** Pulling back by (pullX, pullY) sends the disc the opposite way, faster the further you pull. */
export function launch(disc: Disc, pullX: number, pullY: number): Disc {
  const length = Math.hypot(pullX, pullY);
  if (length === 0) return disc;
  const strength = Math.min(length, MAX_PULL) * POWER;

  return {
    ...disc,
    velocityX: (-pullX / length) * strength,
    velocityY: (-pullY / length) * strength,
  };
}

export function speedOf(disc: Disc): number {
  return Math.hypot(disc.velocityX, disc.velocityY);
}

export function startingDiscs(): Discs {
  return {
    cpu: { velocityX: 0, velocityY: 0, x: ARENA_CENTRE + 20, y: ARENA_CENTRE },
    you: { velocityX: 0, velocityY: 0, x: ARENA_CENTRE - 20, y: ARENA_CENTRE },
  };
}

/** Advances both discs by `deltaMs`: glide, slow down, and bounce off one another. */
export function stepDiscs(discs: Discs, deltaMs: number): Discs {
  const slowDown = Math.exp(-FRICTION_PER_MS * deltaMs);

  const move = (disc: Disc): Disc => {
    const velocityX = disc.velocityX * slowDown;
    const velocityY = disc.velocityY * slowDown;

    return Math.hypot(velocityX, velocityY) < SETTLED_SPEED / 4
      ? { velocityX: 0, velocityY: 0, x: disc.x, y: disc.y }
      : { velocityX, velocityY, x: disc.x + velocityX * deltaMs, y: disc.y + velocityY * deltaMs };
  };

  const you = move(discs.you);
  const cpu = move(discs.cpu);

  const offsetX = cpu.x - you.x;
  const offsetY = cpu.y - you.y;
  const distance = Math.hypot(offsetX, offsetY);
  if (distance === 0 || distance >= DISC_RADIUS * 2) return { cpu, you };

  const normalX = offsetX / distance;
  const normalY = offsetY / distance;
  const overlap = DISC_RADIUS * 2 - distance;
  you.x -= (normalX * overlap) / 2;
  you.y -= (normalY * overlap) / 2;
  cpu.x += (normalX * overlap) / 2;
  cpu.y += (normalY * overlap) / 2;

  // Equal masses: swap the velocity components along the line between the centres.
  const relativeSpeed =
    (you.velocityX - cpu.velocityX) * normalX + (you.velocityY - cpu.velocityY) * normalY;

  if (relativeSpeed > 0) {
    const impulse = (relativeSpeed * (1 + BOUNCE)) / 2;
    you.velocityX -= impulse * normalX;
    you.velocityY -= impulse * normalY;
    cpu.velocityX += impulse * normalX;
    cpu.velocityY += impulse * normalY;
  }

  return { cpu, you };
}

/** How far off the true line the CPU's pull may be, in radians. */
const CPU_ANGLE_ERROR: Record<Difficulty, number> = { easy: 0.35, hard: 0.05, medium: 0.16 };

/** How hard the CPU pulls, as a share of the maximum. */
const CPU_POWER: Record<Difficulty, number> = { easy: 0.45, hard: 0.85, medium: 0.65 };

/** The CPU aims at the player's disc. Returns the pull vector to hand to `launch`. */
export function cpuPull(discs: Discs, difficulty: Difficulty): { x: number; y: number } {
  const angleToYou = Math.atan2(discs.you.y - discs.cpu.y, discs.you.x - discs.cpu.x);
  const angle = angleToYou + gaussian(0, CPU_ANGLE_ERROR[difficulty]);
  // The CPU does not always go full strength, so its shot is hard to predict.
  const length = MAX_PULL * CPU_POWER[difficulty] * randomBetween(0.45, 1);

  // Pulling opposite to the shot direction.
  return { x: -Math.cos(angle) * length, y: -Math.sin(angle) * length };
}
