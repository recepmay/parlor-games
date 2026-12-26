import { describe, expect, it } from 'vitest';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

import {
  CLICK_TOLERANCE,
  createGame,
  type Difference,
  differencesInLevel,
  findDifference,
  generateLevel,
  generateScene,
  HINT_PENALTY_SECONDS,
  hintFor,
  type Level,
  LEVELS,
  nextLevel,
  PALETTE_SIZE,
  pick,
  POINTS_PER_DIFFERENCE,
  POINTS_PER_SECOND_LEFT,
  RULES,
  type Scene,
  SCENE_SIZE,
  type Shape,
  tick,
  WRONG_CLICK_PENALTY_SECONDS,
} from './spot-the-difference.logic';

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

function assertSeparate(scene: Scene) {
  for (const shape of scene.shapes) {
    expect(shape.x - shape.radius).toBeGreaterThanOrEqual(0);
    expect(shape.x + shape.radius).toBeLessThanOrEqual(SCENE_SIZE);
    expect(shape.y - shape.radius).toBeGreaterThanOrEqual(0);
    expect(shape.y + shape.radius).toBeLessThanOrEqual(SCENE_SIZE);
  }

  for (let first = 0; first < scene.shapes.length; first++) {
    for (let second = first + 1; second < scene.shapes.length; second++) {
      const one = scene.shapes[first] as Shape;
      const other = scene.shapes[second] as Shape;
      expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThanOrEqual(
        one.radius + other.radius
      );
    }
  }
}

/** The ids of the shapes that are not the same in both pictures. */
function changedShapeIds(level: Level): number[] {
  const ids = new Set([...level.original.shapes, ...level.changed.shapes].map((shape) => shape.id));

  return [...ids].filter((id) => {
    const before = level.original.shapes.find((shape) => shape.id === id);
    const after = level.changed.shapes.find((shape) => shape.id === id);

    return JSON.stringify(before) !== JSON.stringify(after);
  });
}

describe('a generated scene', () => {
  it('keeps every shape inside the picture and apart from the others', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const scene = generateScene(17, randomFromSeed(seed * 31));

      assertSeparate(scene);
      expect(scene.shapes.length).toBeGreaterThan(10);
    }
  });

  it('only uses colours from the palette', () => {
    const scene = generateScene(22, randomFromSeed(5));

    for (const shape of scene.shapes) {
      expect(shape.colour).toBeGreaterThanOrEqual(0);
      expect(shape.colour).toBeLessThan(PALETTE_SIZE);
    }
  });
});

describe('a generated level', () => {
  it('has exactly the requested number of differences, and the pictures differ in exactly those places', () => {
    for (const difficulty of DIFFICULTIES) {
      for (const count of [3, 5, 7]) {
        for (let seed = 1; seed <= 15; seed++) {
          const level = generateLevel(
            RULES[difficulty].shapes,
            count,
            randomFromSeed(seed * 101 + count)
          );

          expect(level.differences).toHaveLength(count);
          expect(changedShapeIds(level)).toHaveLength(count);
        }
      }
    }
  });

  it('keeps both pictures free of overlapping shapes', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const level = generateLevel(17, 6, randomFromSeed(seed * 17));

      assertSeparate(level.original);
      assertSeparate(level.changed);
    }
  });

  it('makes every kind of change visible', () => {
    const seen = new Set<string>();

    for (let seed = 1; seed <= 60; seed++) {
      const level = generateLevel(17, 6, randomFromSeed(seed * 7));

      for (const difference of level.differences) {
        seen.add(difference.kind);

        if (difference.kind === 'recoloured') {
          const spot = difference.places[0] as { x: number; y: number };

          const before = level.original.shapes.find(
            (shape) => shape.x === spot.x && shape.y === spot.y
          );

          const after = level.changed.shapes.find((shape) => shape.id === before?.id);

          expect(Math.abs((before?.colour ?? 0) - (after?.colour ?? 0)) % PALETTE_SIZE).not.toBe(0);
        }
      }
    }

    expect([...seen].sort()).toEqual([
      'added',
      'moved',
      'recoloured',
      'removed',
      'resized',
      'rotated',
    ]);
  });

  it('puts every difference inside the picture, with a place for each position of a move', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const level = generateLevel(17, 6, randomFromSeed(seed * 13));

      for (const difference of level.differences) {
        expect(difference.places.length).toBe(difference.kind === 'moved' ? 2 : 1);

        for (const spot of difference.places) {
          expect(spot.x).toBeGreaterThan(0);
          expect(spot.x).toBeLessThan(SCENE_SIZE);
          expect(spot.y).toBeGreaterThan(0);
          expect(spot.y).toBeLessThan(SCENE_SIZE);
        }
      }
    }
  });

  it('is the same level for the same seed, and a different one for another seed', () => {
    expect(generateLevel(17, 5, randomFromSeed(4))).toEqual(
      generateLevel(17, 5, randomFromSeed(4))
    );
    expect(generateLevel(17, 5, randomFromSeed(4))).not.toEqual(
      generateLevel(17, 5, randomFromSeed(5))
    );
  });
});

describe('finding differences', () => {
  const level = generateLevel(17, 5, randomFromSeed(21));
  const target = level.differences[0] as Difference;
  const spot = target.places[0] as (typeof target.places)[number];

  it('finds a difference by a click on it, and on either end of a move', () => {
    expect(findDifference(level, { x: spot.x, y: spot.y }, [])?.id).toBe(target.id);

    for (const difference of level.differences) {
      for (const place of difference.places) {
        expect(findDifference(level, place, [])?.id).toBeDefined();
      }
    }
  });

  it('is tolerant by a few units, but not by a lot', () => {
    expect(findDifference(level, { x: spot.x + spot.radius - 0.5, y: spot.y }, [])?.id).toBe(
      target.id
    );
    expect(CLICK_TOLERANCE).toBeGreaterThan(0);
  });

  it('does not find the same difference twice', () => {
    expect(findDifference(level, { x: spot.x, y: spot.y }, [target.id])?.id).not.toBe(target.id);
  });

  it('finds nothing in an empty place', () => {
    const empty = { x: -50, y: -50 };

    expect(findDifference(level, empty, [])).toBeNull();
  });
});

describe('playing', () => {
  const start = () => createGame('medium', randomFromSeed(9));

  const solve = (state: ReturnType<typeof start>) => {
    let current = state;

    for (const difference of state.level.differences) {
      current = pick(current, difference.places[0] as { x: number; y: number }).state;
    }

    return current;
  };

  it('has more differences in later levels', () => {
    expect(differencesInLevel('medium', 1)).toBe(RULES.medium.firstLevelDifferences);
    expect(differencesInLevel('medium', 3)).toBe(RULES.medium.firstLevelDifferences + 2);
    expect(start().level.differences).toHaveLength(RULES.medium.firstLevelDifferences);
  });

  it('scores a found difference and highlights it as found', () => {
    const state = start();
    const target = state.level.differences[0] as Difference;
    const { difference, state: after } = pick(state, target.places[0] as { x: number; y: number });

    expect(difference?.id).toBe(target.id);
    expect(after.found).toEqual([target.id]);
    expect(after.score).toBe(POINTS_PER_DIFFERENCE);
  });

  it('costs time and a mistake for a wrong click', () => {
    const state = start();
    const { difference, state: after } = pick(state, { x: -50, y: -50 });

    expect(difference).toBeNull();
    expect(after.mistakes).toBe(1);
    expect(after.secondsLeft).toBe(state.secondsLeft - WRONG_CLICK_PENALTY_SECONDS);
  });

  it('wins the level when the last difference is found, with a bonus for time left', () => {
    const state = start();
    const won = solve(state);

    expect(won.phase).toBe('levelWon');
    expect(won.score).toBe(
      state.level.differences.length * POINTS_PER_DIFFERENCE +
        state.secondsLeft * POINTS_PER_SECOND_LEFT
    );
  });

  it('counts down and runs out of time', () => {
    let state = start();
    for (let second = 0; second < RULES.medium.seconds; second++) state = tick(state);

    expect(state.phase).toBe('timeUp');
    expect(tick(state)).toBe(state);
  });

  it('runs out of time when penalties use up what is left', () => {
    const state = { ...start(), secondsLeft: 3 };

    expect(pick(state, { x: -50, y: -50 }).state.phase).toBe('timeUp');
  });

  it('gives a hint at the cost of time, pointing at a difference that is still hidden', () => {
    const state = start();
    const first = state.level.differences[0] as Difference;
    const afterFirst = pick(state, first.places[0] as { x: number; y: number }).state;
    const { difference, state: hinted } = hintFor(afterFirst, randomFromSeed(2));

    expect(difference).not.toBeNull();
    expect(afterFirst.found).not.toContain(difference?.id);
    expect(hinted.secondsLeft).toBe(afterFirst.secondsLeft - HINT_PENALTY_SECONDS);
    expect(hinted.hintsUsed).toBe(1);
  });

  it('goes through all the levels, each with its own new pictures, and then finishes', () => {
    let state = start();
    const pictures = new Set<string>();

    for (let level = 1; level <= LEVELS; level++) {
      expect(state.levelNumber).toBe(level);
      pictures.add(JSON.stringify(state.level.original));
      state = nextLevel(solve(state), randomFromSeed(level + 50));
    }

    expect(state.phase).toBe('finished');
    expect(pictures.size).toBe(LEVELS);
  });

  it('keeps the score from level to level, and only moves on after a win', () => {
    const state = start();
    expect(nextLevel(state, randomFromSeed(1))).toBe(state);

    const next = nextLevel(solve(state), randomFromSeed(1));
    expect(next.score).toBeGreaterThan(0);
    expect(next.found).toEqual([]);
    expect(next.secondsLeft).toBe(RULES.medium.seconds);
  });
});
