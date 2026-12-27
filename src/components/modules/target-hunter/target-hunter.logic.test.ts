import { describe, expect, it } from 'vitest';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

import {
  accuracyOf,
  advance,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  findSpot,
  hitTarget,
  MAX_TARGETS,
  MISS_PENALTY,
  missClick,
  newPlay,
  type Play,
  RULES,
  secondsLeft,
  type Target,
  TARGET_SIZES,
} from './target-hunter.logic';

const rules = RULES.medium;
const middle = () => 0.5;

/** A random generator that cycles through the given numbers, to place targets where a test wants them. */
const sequence = (numbers: number[]) => {
  let position = 0;

  return () => numbers[position++ % numbers.length] as number;
};

const target = (overrides: Partial<Target> = {}): Target => ({
  expiresAt: 10,
  id: 1,
  size: 'large',
  x: 50,
  y: 40,
  ...overrides,
});

const withTargets = (targets: Target[], overrides: Partial<Play> = {}): Play => ({
  ...newPlay(),
  targets,
  ...overrides,
});

describe('sizes', () => {
  it('pays more for smaller targets', () => {
    expect(TARGET_SIZES.small.points).toBeGreaterThan(TARGET_SIZES.medium.points);
    expect(TARGET_SIZES.medium.points).toBeGreaterThan(TARGET_SIZES.large.points);
    expect(TARGET_SIZES.small.diameter).toBeLessThan(TARGET_SIZES.medium.diameter);
    expect(TARGET_SIZES.medium.diameter).toBeLessThan(TARGET_SIZES.large.diameter);
  });
});

describe('placing targets', () => {
  it('always keeps a target wholly inside the field', () => {
    for (const size of ['large', 'medium', 'small'] as const) {
      const radius = TARGET_SIZES[size].diameter / 2;

      for (const roll of [0, 0.5, 0.999999]) {
        const spot = findSpot([], size, () => roll)!;

        expect(spot.x - radius).toBeGreaterThanOrEqual(0);
        expect(spot.x + radius).toBeLessThanOrEqual(FIELD_WIDTH);
        expect(spot.y - radius).toBeGreaterThanOrEqual(0);
        expect(spot.y + radius).toBeLessThanOrEqual(FIELD_HEIGHT);
      }
    }
  });

  it('keeps clear of other targets, and gives up when there is no room', () => {
    const crowded = target({ x: FIELD_WIDTH / 2, y: FIELD_HEIGHT / 2 });

    const spot = findSpot([crowded], 'large', Math.random)!;
    expect(Math.hypot(spot.x - crowded.x, spot.y - crowded.y)).toBeGreaterThanOrEqual(16);

    expect(findSpot([crowded], 'large', () => 0.5)).toBeNull();
  });
});

describe('the clock', () => {
  it('starts with no targets and brings the first one soon', () => {
    const start = newPlay();

    expect(start.targets).toEqual([]);
    const later = advance(start, 0.4, rules, middle).play;

    expect(later.targets).toHaveLength(1);
    expect(later.targets[0]?.expiresAt).toBeCloseTo(0.4 + rules.lifetime, 5);
  });

  it('never has more targets at once than the limit', () => {
    let play = newPlay();

    for (let frame = 0; frame < 200; frame++) {
      play = advance(play, 0.05, { ...rules, duration: 1000, lifetime: 100 }, Math.random).play;
    }

    expect(play.targets.length).toBeLessThanOrEqual(MAX_TARGETS);
    expect(play.targets.length).toBe(MAX_TARGETS);
  });

  it('removes a target when its time is up, without scoring or penalty', () => {
    const play = withTargets([target({ expiresAt: 1 })], { spawnIn: 100 });

    const result = advance(play, 1.1, rules, middle);

    expect(result.events).toEqual(['expired']);
    expect(result.play.targets).toEqual([]);
    expect(result.play.score).toBe(0);
    expect(result.play.misses).toBe(0);
  });

  it('keeps the same list when nothing changed, so the screen need not update', () => {
    const play = withTargets([target()], { spawnIn: 100 });

    expect(advance(play, 0.1, rules, middle).play.targets).toBe(play.targets);
  });

  it('counts down and ends the game when the time is up', () => {
    const play = withTargets([target()], { elapsed: rules.duration - 1, spawnIn: 100 });

    expect(secondsLeft(play, rules)).toBe(1);
    const result = advance(play, 1.5, rules, middle);

    expect(result.events).toContain('over');
    expect(result.play.status).toBe('over');
    expect(result.play.elapsed).toBe(rules.duration);
    expect(result.play.targets).toEqual([]);
    expect(secondsLeft(result.play, rules)).toBe(0);
  });

  it('does nothing once the game is over', () => {
    const over = { ...newPlay(), status: 'over' as const };

    expect(advance(over, 1, rules, middle).play).toBe(over);
    expect(missClick(over).play).toBe(over);
    expect(hitTarget({ ...over, targets: [target()] }, 1).play.score).toBe(0);
  });

  it('spawns every size over time', () => {
    const sizes = new Set<string>();
    const random = randomFromSeed(1);
    let play = newPlay();

    for (let frame = 0; frame < 400; frame++) {
      play = advance({ ...play, targets: [] }, 0.05, { ...rules, duration: 1000 }, random).play;
      for (const spawned of play.targets) sizes.add(spawned.size);
    }

    expect([...sizes].sort()).toEqual(['large', 'medium', 'small']);
  });

  it('makes the spawn rate and the lifetime tighter on higher levels', () => {
    expect(RULES.hard.lifetime).toBeLessThan(RULES.easy.lifetime);
    expect(RULES.hard.spawnInterval).toBeLessThan(RULES.easy.spawnInterval);
    expect(RULES.hard.goal).toBeGreaterThan(RULES.easy.goal);
    expect(RULES.hard.duration).toBeLessThan(RULES.easy.duration);
  });
});

describe('clicks', () => {
  it('scores the points of the size that was hit and removes the target', () => {
    const play = withTargets([
      target({ id: 1, size: 'large' }),
      target({ id: 2, size: 'small', x: 10, y: 10 }),
    ]);

    const result = hitTarget(play, 2);

    expect(result.events).toEqual(['hit']);
    expect(result.play.score).toBe(TARGET_SIZES.small.points);
    expect(result.play.hits).toBe(1);
    expect(result.play.targets.map((remaining) => remaining.id)).toEqual([1]);
  });

  it('ignores a click on a target that is already gone', () => {
    const play = withTargets([target()]);

    const once = hitTarget(play, 1).play;

    expect(hitTarget(once, 1).events).toEqual([]);
    expect(hitTarget(once, 1).play.score).toBe(TARGET_SIZES.large.points);
  });

  it('takes points off for a miss, never below zero, and counts it against accuracy', () => {
    const scored = hitTarget(withTargets([target({ size: 'medium' })]), 1).play;

    const missed = missClick(scored);
    let drained = missed.play;
    for (let extra = 0; extra < 4; extra++) drained = missClick(drained).play;

    expect(missed.events).toEqual(['miss']);
    expect(missed.play.score).toBe(TARGET_SIZES.medium.points - MISS_PENALTY);
    expect(drained.score).toBe(0);
    expect(drained.misses).toBe(5);
  });

  it('measures accuracy as hits over all clicks', () => {
    expect(accuracyOf(newPlay())).toBe(100);
    expect(accuracyOf({ ...newPlay(), hits: 3, misses: 1 })).toBe(75);
    expect(accuracyOf({ ...newPlay(), hits: 1, misses: 2 })).toBe(33);
    expect(accuracyOf({ ...newPlay(), hits: 0, misses: 4 })).toBe(0);
  });
});

describe('a whole game', () => {
  it('can be won by hitting what appears', () => {
    const random = sequence([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]);
    let play = newPlay();

    for (let step = 0; step < 2000 && play.status === 'playing'; step++) {
      play = advance(play, 0.05, rules, random).play;
      for (const visible of play.targets) play = hitTarget(play, visible.id).play;
    }

    expect(play.status).toBe('over');
    expect(play.score).toBeGreaterThanOrEqual(rules.goal);
    expect(accuracyOf(play)).toBe(100);
  });
});
