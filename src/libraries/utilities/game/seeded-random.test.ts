import { describe, expect, it } from 'vitest';

import { drawFromSeed, drawIntegerFromSeed, randomFromSeed } from './seeded-random';

describe('seeded random numbers', () => {
  it('gives the same number for the same seed', () => {
    expect(drawFromSeed(42)).toEqual(drawFromSeed(42));
  });

  it('gives different numbers for different seeds', () => {
    expect(drawFromSeed(1).value).not.toBe(drawFromSeed(2).value);
  });

  it('stays in the range 0 up to 1', () => {
    let seed = 7;

    for (let draw = 0; draw < 1000; draw++) {
      const result = drawFromSeed(seed);
      expect(result.value).toBeGreaterThanOrEqual(0);
      expect(result.value).toBeLessThan(1);
      seed = result.nextSeed;
    }
  });

  it('draws whole numbers inside the asked range and covers all of it', () => {
    const seen = new Set<number>();
    let seed = 3;

    for (let draw = 0; draw < 200; draw++) {
      const result = drawIntegerFromSeed(seed, 2, 6);
      seen.add(result.value);
      seed = result.nextSeed;
    }

    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });

  it('wraps a seed as a repeatable sequence', () => {
    const first = randomFromSeed(9);
    const second = randomFromSeed(9);

    expect([first(), first(), first()]).toEqual([second(), second(), second()]);
  });
});
