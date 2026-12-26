import type { Level } from '@/types/game';

/** The field is measured in units, 100 wide, so that sizes are the same share of the field on every screen. */
export const FIELD_WIDTH = 100;
export const FIELD_HEIGHT = 75;
export const MAX_TARGETS = 3;
export const MISS_PENALTY = 5;

const FIRST_SPAWN_SECONDS = 0.3;

/** Each wait for the next target is the usual wait times a number between these two. */
const SPAWN_VARIATION_LOW = 0.8;
const SPAWN_VARIATION_RANGE = 0.4;
const PLACEMENT_ATTEMPTS = 12;
const TARGET_SPACING = 2;

export interface SizeSpec {
  /** Width of the target in field units. */
  diameter: number;
  points: number;
  /** How often this size is chosen compared to the others. */
  weight: number;
}

export type TargetSize = 'large' | 'medium' | 'small';

/** Smaller targets are harder to hit, so they are worth more. */
export const TARGET_SIZES: Record<TargetSize, SizeSpec> = {
  large: { diameter: 16, points: 10, weight: 50 },
  medium: { diameter: 11, points: 20, weight: 30 },
  small: { diameter: 8, points: 40, weight: 20 },
};

const SIZE_ORDER: TargetSize[] = ['large', 'medium', 'small'];

export type Event = 'expired' | 'hit' | 'miss' | 'over';

export interface Play {
  /** Seconds played. */
  elapsed: number;
  hits: number;
  misses: number;
  nextId: number;
  score: number;
  /** Seconds until the next target appears. */
  spawnIn: number;
  status: 'over' | 'playing';
  targets: Target[];
}

export interface Rules {
  /** Seconds in a game. */
  duration: number;
  goal: number;
  /** Seconds a target stays. */
  lifetime: number;
  /** Seconds between targets, on average. */
  spawnInterval: number;
}

export interface StepResult {
  events: Event[];
  play: Play;
}

export interface Target {
  /** The game clock time, in seconds, at which the target goes away by itself. */
  expiresAt: number;
  id: number;
  size: TargetSize;
  /** Centre of the target in field units. */
  x: number;
  y: number;
}

export const RULES: Record<Level, Rules> = {
  easy: { duration: 40, goal: 250, lifetime: 2.6, spawnInterval: 0.75 },
  hard: { duration: 25, goal: 550, lifetime: 1.5, spawnInterval: 0.5 },
  medium: { duration: 30, goal: 400, lifetime: 2, spawnInterval: 0.6 },
  veryEasy: { duration: 45, goal: 150, lifetime: 3.2, spawnInterval: 0.9 },
  veryHard: { duration: 25, goal: 650, lifetime: 1.25, spawnInterval: 0.44 },
};

export const newPlay = (): Play => ({
  elapsed: 0,
  hits: 0,
  misses: 0,
  nextId: 1,
  score: 0,
  spawnIn: FIRST_SPAWN_SECONDS,
  status: 'playing',
  targets: [],
});

/** The share of clicks that hit, as a whole percentage. It is 100 before the first click. */
export function accuracyOf(play: Play): number {
  const clicks = play.hits + play.misses;

  return clicks === 0 ? 100 : Math.round((play.hits / clicks) * 100);
}

export const secondsLeft = (play: Play, rules: Rules) =>
  Math.ceil(Math.max(0, rules.duration - play.elapsed));

/** Moves the clock on. Targets go when their time is up, new ones appear, and the game ends when the time does. */
export function advance(
  play: Play,
  seconds: number,
  rules: Rules,
  random: () => number = Math.random
): StepResult {
  if (play.status !== 'playing') return { events: [], play };
  const events: Event[] = [];
  const elapsed = Math.min(rules.duration, play.elapsed + seconds);
  let targets = play.targets;
  const stillThere = targets.filter((target) => target.expiresAt > elapsed);

  if (stillThere.length !== targets.length) {
    events.push('expired');
    targets = stillThere;
  }

  let { nextId, spawnIn } = play;
  spawnIn -= seconds;

  while (spawnIn <= 0 && elapsed < rules.duration) {
    if (targets.length < MAX_TARGETS) {
      const size = pickSize(random);
      const spot = findSpot(targets, size, random);

      if (spot) {
        targets = [...targets, { expiresAt: elapsed + rules.lifetime, id: nextId, size, ...spot }];
        nextId++;
      }
    }

    spawnIn += rules.spawnInterval * (SPAWN_VARIATION_LOW + random() * SPAWN_VARIATION_RANGE);
  }

  if (elapsed >= rules.duration) {
    events.push('over');

    return { events, play: { ...play, elapsed, nextId, spawnIn, status: 'over', targets: [] } };
  }

  return { events, play: { ...play, elapsed, nextId, spawnIn, targets } };
}

/** A place for a new target that is wholly inside the field and clear of the others, or null if none was found. */
export function findSpot(
  targets: Target[],
  size: TargetSize,
  random: () => number
): null | { x: number; y: number } {
  const radius = TARGET_SIZES[size].diameter / 2;

  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
    const x = radius + random() * (FIELD_WIDTH - radius * 2);
    const y = radius + random() * (FIELD_HEIGHT - radius * 2);

    const clear = targets.every((other) => {
      const minimumDistance = radius + TARGET_SIZES[other.size].diameter / 2 + TARGET_SPACING;

      return Math.hypot(other.x - x, other.y - y) >= minimumDistance;
    });

    if (clear) return { x, y };
  }

  return null;
}

/** A click on a target scores its points. */
export function hitTarget(play: Play, targetId: number): StepResult {
  const target = play.targets.find((candidate) => candidate.id === targetId);
  if (play.status !== 'playing' || !target) return { events: [], play };

  return {
    events: ['hit'],
    play: {
      ...play,
      hits: play.hits + 1,
      score: play.score + TARGET_SIZES[target.size].points,
      targets: play.targets.filter((candidate) => candidate !== target),
    },
  };
}

/** A click on the field and not on a target costs points, and counts against the accuracy. */
export function missClick(play: Play): StepResult {
  if (play.status !== 'playing') return { events: [], play };

  return {
    events: ['miss'],
    play: { ...play, misses: play.misses + 1, score: Math.max(0, play.score - MISS_PENALTY) },
  };
}

function pickSize(random: () => number): TargetSize {
  const total = SIZE_ORDER.reduce((sum, size) => sum + TARGET_SIZES[size].weight, 0);
  let roll = random() * total;

  for (const size of SIZE_ORDER) {
    roll -= TARGET_SIZES[size].weight;
    if (roll < 0) return size;
  }

  return 'large';
}
