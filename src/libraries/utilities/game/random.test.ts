import { describe, expect, it } from 'vitest';

import {
  gaussian,
  integerFrom,
  pick,
  pickFrom,
  randomInt,
  sample,
  shuffle,
  weightedPick,
} from './random';
import { randomFromSeed } from './seeded-random';

const LETTERS = ['a', 'b', 'c', 'd', 'e'];
const RUNS = 200;

describe('random helpers', () => {
  it('picks only items of the list, and refuses an empty one', () => {
    for (let run = 0; run < RUNS; run++) expect(LETTERS).toContain(pick(LETTERS));
    expect(() => pick([])).toThrow();
  });

  it('picks the same item for the same random number', () => {
    expect(pickFrom(LETTERS, () => 0)).toBe('a');
    expect(pickFrom(LETTERS, () => 0.999)).toBe('e');
  });

  it('never reaches the upper limit of a whole number', () => {
    const numbers = Array.from({ length: RUNS }, () => randomInt(2, 5));
    expect(numbers.every((value) => value >= 2 && value < 5 && Number.isInteger(value))).toBe(true);
  });

  it('turns a random number into a whole one, also when it is out of range', () => {
    expect(integerFrom(0, 2000, 5000)).toBe(2000);
    expect(integerFrom(0.5, 2000, 5000)).toBe(3500);
    expect(integerFrom(-3, 2000, 5000)).toBe(2000);
    expect(integerFrom(1, 2000, 5000)).toBeLessThan(5000);
  });

  it('shuffles into a new list with the same items, and the same way for the same seed', () => {
    const shuffled = shuffle(LETTERS, randomFromSeed(7));
    expect([...shuffled].sort()).toEqual(LETTERS);
    expect(LETTERS).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(shuffle(LETTERS, randomFromSeed(7))).toEqual(shuffled);
  });

  it('samples different items, and all of them when more are asked for', () => {
    expect(new Set(sample(LETTERS, 3)).size).toBe(3);
    expect(sample(LETTERS, 9)).toHaveLength(LETTERS.length);
  });

  it('never picks an item without weight', () => {
    const weightOf = (letter: string) => (letter === 'c' ? 1 : 0);
    for (let run = 0; run < RUNS; run++)
      expect(['a', 'c']).toContain(weightedPick(LETTERS, weightOf));
  });

  it('spreads normal samples around the middle', () => {
    const samples = Array.from({ length: 4000 }, () => gaussian(10, 2));
    const average = samples.reduce((sum, value) => sum + value, 0) / samples.length;
    expect(Math.abs(average - 10)).toBeLessThan(0.3);
  });
});
