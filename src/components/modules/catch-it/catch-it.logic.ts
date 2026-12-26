import type { Level } from '@/types/game';

import { circleHitsRectangle, clamp } from '@/libraries/utilities/game/collision';
import { drawFromSeed } from '@/libraries/utilities/game/seeded-random';

export const FIELD_WIDTH = 300;
export const FIELD_HEIGHT = 450;
export const BASKET = { height: 22, width: 60, y: 410 } as const;
export const ITEM_RADIUS = 11;
export const STARTING_LIVES = 3;
export const BOMB_SCORE_PENALTY = 2;

const BASKET_SPEED = 300;
const SIDE_MARGIN = ITEM_RADIUS + 2;

/** Fall speed grows this much per second of play, up to a cap that keeps the game fair. */
const MAXIMUM_SPEED_FACTOR = 2.4;
const STAR_CHANCE = 0.1;

export type Direction = -1 | 0 | 1;

export interface Item {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
}

export type ItemKind = 'apple' | 'bomb' | 'star';

export interface Play {
  basketX: number;
  elapsedSeconds: number;
  items: Item[];
  lives: number;
  nextId: number;
  score: number;
  seed: number;
  /** Seconds until the next object appears. */
  spawnTimer: number;
}

export interface Rules {
  accelerationPerSecond: number;
  bombChance: number;
  goal: number;
  maximumSpawnGap: number;
  minimumSpawnGap: number;
  startSpeed: number;
}

export interface Step {
  /** What the basket caught during this step. */
  caught: ItemKind[];
  isOver: boolean;
  play: Play;
}

export const POINTS: Readonly<Record<Exclude<ItemKind, 'bomb'>, number>> = { apple: 1, star: 3 };

export const RULES: Record<Level, Rules> = {
  easy: {
    accelerationPerSecond: 3,
    bombChance: 0.18,
    goal: 15,
    maximumSpawnGap: 1.1,
    minimumSpawnGap: 0.6,
    startSpeed: 110,
  },
  hard: {
    accelerationPerSecond: 5,
    bombChance: 0.32,
    goal: 40,
    maximumSpawnGap: 0.8,
    minimumSpawnGap: 0.38,
    startSpeed: 170,
  },
  medium: {
    accelerationPerSecond: 4,
    bombChance: 0.25,
    goal: 25,
    maximumSpawnGap: 0.95,
    minimumSpawnGap: 0.48,
    startSpeed: 140,
  },
  veryEasy: {
    accelerationPerSecond: 2,
    bombChance: 0.12,
    goal: 8,
    maximumSpawnGap: 1.3,
    minimumSpawnGap: 0.75,
    startSpeed: 85,
  },
  veryHard: {
    accelerationPerSecond: 6,
    bombChance: 0.38,
    goal: 55,
    maximumSpawnGap: 0.68,
    minimumSpawnGap: 0.32,
    startSpeed: 190,
  },
};

/** Moves the game on by a short time. `direction` is the held key: left, none or right. */
export function advance(play: Play, seconds: number, rules: Rules, direction: Direction): Step {
  let next: Play = moveBasketTo(play, play.basketX + direction * BASKET_SPEED * seconds);
  next = {
    ...next,
    elapsedSeconds: next.elapsedSeconds + seconds,
    spawnTimer: next.spawnTimer - seconds,
  };

  const speed = fallSpeed(rules, next.elapsedSeconds);
  const basket = basketRectangle(next);
  const caught: ItemKind[] = [];
  const remaining: Item[] = [];
  let { lives, score } = next;

  for (const item of next.items) {
    const moved = { ...item, y: item.y + speed * seconds };

    if (circleHitsRectangle(moved.x, moved.y, ITEM_RADIUS, basket)) {
      caught.push(moved.kind);

      if (moved.kind === 'bomb') {
        lives -= 1;
        score = Math.max(0, score - BOMB_SCORE_PENALTY);
      } else {
        score += POINTS[moved.kind];
      }
    } else if (moved.y - ITEM_RADIUS <= FIELD_HEIGHT) {
      remaining.push(moved);
    }
  }

  next = { ...next, items: remaining, lives, score };

  while (next.spawnTimer <= 0) {
    next = spawnItem(next, rules);
    next = { ...next, spawnTimer: next.spawnTimer + spawnGap(rules, next.elapsedSeconds) };
  }

  return { caught, isOver: next.lives <= 0, play: next };
}

/** How fast objects fall after this many seconds of play. */
export function fallSpeed(rules: Rules, elapsedSeconds: number): number {
  const speed = rules.startSpeed + rules.accelerationPerSecond * elapsedSeconds;

  return Math.min(speed, rules.startSpeed * MAXIMUM_SPEED_FACTOR);
}

/** Puts the middle of the basket at a field position, keeping it inside the field. */
export function moveBasketTo(play: Play, fieldX: number): Play {
  return { ...play, basketX: clamp(fieldX, BASKET.width / 2, FIELD_WIDTH - BASKET.width / 2) };
}

export function newPlay(seed: number): Play {
  return {
    basketX: FIELD_WIDTH / 2,
    elapsedSeconds: 0,
    items: [],
    lives: STARTING_LIVES,
    nextId: 1,
    score: 0,
    seed,
    spawnTimer: 0.6,
  };
}

/** The time between objects after this many seconds of play. It shrinks to a minimum. */
export function spawnGap(rules: Rules, elapsedSeconds: number): number {
  const shrink = elapsedSeconds * 0.012;

  return Math.max(rules.minimumSpawnGap, rules.maximumSpawnGap - shrink);
}

function basketRectangle(play: Play) {
  return {
    height: BASKET.height,
    width: BASKET.width,
    x: play.basketX - BASKET.width / 2,
    y: BASKET.y,
  };
}

function spawnItem(play: Play, rules: Rules): Play {
  const kindDraw = drawFromSeed(play.seed);
  const columnDraw = drawFromSeed(kindDraw.nextSeed);

  const kind: ItemKind =
    kindDraw.value < rules.bombChance
      ? 'bomb'
      : kindDraw.value > 1 - STAR_CHANCE
        ? 'star'
        : 'apple';

  const item: Item = {
    id: play.nextId,
    kind,
    x: SIDE_MARGIN + columnDraw.value * (FIELD_WIDTH - SIDE_MARGIN * 2),
    y: -ITEM_RADIUS,
  };

  return {
    ...play,
    items: [...play.items, item],
    nextId: play.nextId + 1,
    seed: columnDraw.nextSeed,
  };
}
