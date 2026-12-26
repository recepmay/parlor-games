import { describe, expect, it } from 'vitest';

import {
  buildSequence,
  createQuestion,
  KINDS_BY_TIER,
  lastTier,
  parseAnswer,
  type PatternKind,
  pointsFor,
  ROUNDS,
  SEQUENCE_LENGTH,
  tierFor,
} from './number-detective.logic';

const differences = (terms: number[]) =>
  terms.slice(1).map((term, index) => term - (terms[index] as number));

describe('number detective sequences', () => {
  const RUN_COUNT = 40;

  it('adds the same step each time', () => {
    for (let run = 0; run < RUN_COUNT; run++) {
      const steps = differences(buildSequence('add', 6, 2));

      expect(new Set(steps).size).toBe(1);
      expect(steps[0]).toBeGreaterThan(0);
    }
  });

  it('subtracts a fixed step and stays positive', () => {
    for (let run = 0; run < RUN_COUNT; run++) {
      const terms = buildSequence('subtract', 6, 3);

      expect(new Set(differences(terms)).size).toBe(1);
      expect(differences(terms)[0]).toBeLessThan(0);
      expect(terms.every((term) => term > 0)).toBe(true);
    }
  });

  it('multiplies by a fixed ratio', () => {
    for (let run = 0; run < RUN_COUNT; run++) {
      const terms = buildSequence('multiply', 6, 1);
      const ratio = (terms[1] as number) / (terms[0] as number);

      expect(terms.slice(1).every((term, index) => term === (terms[index] as number) * ratio)).toBe(
        true
      );
    }
  });

  it('makes squares, optionally shifted by a constant on the last tier', () => {
    for (let run = 0; run < RUN_COUNT; run++) {
      const plain = buildSequence('square', 6, 0);
      expect(plain.every((term) => Number.isInteger(Math.sqrt(term)))).toBe(true);

      const shifted = buildSequence('square', 6, lastTier);
      expect(differences(shifted)[1]).toBe((differences(shifted)[0] as number) + 2);
    }
  });

  it('grows the step by a fixed amount each time', () => {
    for (let run = 0; run < RUN_COUNT; run++) {
      const steps = differences(buildSequence('growing', 6, 3));

      expect(new Set(differences(steps)).size).toBe(1);
      expect(differences(steps)[0]).toBeGreaterThan(0);
    }
  });

  it('alternates between going up and going down, and climbs overall', () => {
    for (let run = 0; run < RUN_COUNT; run++) {
      const terms = buildSequence('alternating', 6, 3);
      const steps = differences(terms);

      expect(steps.filter((step) => step > 0)).toHaveLength(3);
      expect(steps.filter((step) => step < 0)).toHaveLength(2);
      expect(terms[5]).toBeGreaterThan(terms[0] as number);
    }
  });

  it('sums the two terms before for fibonacci patterns', () => {
    for (let run = 0; run < RUN_COUNT; run++) {
      const terms = buildSequence('fibonacci', 6, 3);

      expect(
        terms
          .slice(2)
          .every((term, index) => term === (terms[index] as number) + (terms[index + 1] as number))
      ).toBe(true);
    }
  });
});

describe('number detective questions', () => {
  it('hides one term from the third onwards, so there is always something to go on', () => {
    for (let round = 0; round < ROUNDS; round++) {
      for (const difficulty of ['easy', 'medium', 'hard'] as const) {
        const question = createQuestion(round, difficulty);

        expect(question.terms).toHaveLength(SEQUENCE_LENGTH);
        expect(question.hiddenIndex).toBeGreaterThanOrEqual(2);
        expect(question.hiddenIndex).toBeLessThan(SEQUENCE_LENGTH);
        expect(question.answer).toBe(question.terms[question.hiddenIndex]);
      }
    }
  });

  it('only uses patterns that the tier allows', () => {
    for (let round = 0; round < ROUNDS; round++) {
      const allowed = KINDS_BY_TIER[tierFor(round, 'medium')] as readonly PatternKind[];

      expect(allowed).toContain(createQuestion(round, 'medium').kind);
    }
  });

  it('gets harder as the rounds go on, and starts further along on harder levels', () => {
    expect(tierFor(0, 'easy')).toBe(0);
    expect(tierFor(9, 'easy')).toBeGreaterThan(tierFor(0, 'easy'));
    expect(tierFor(0, 'hard')).toBeGreaterThan(tierFor(0, 'easy'));
    expect(tierFor(99, 'hard')).toBe(lastTier);
  });
});

describe('number detective scoring and answers', () => {
  it('pays more for later rounds and halves the reward after a hint', () => {
    expect(pointsFor(0, false)).toBe(100);
    expect(pointsFor(5, false)).toBe(150);
    expect(pointsFor(5, true)).toBe(75);
  });

  it('accepts whole numbers only', () => {
    expect(parseAnswer(' 42 ')).toBe(42);
    expect(parseAnswer('-7')).toBe(-7);
    expect(parseAnswer('')).toBeNull();
    expect(parseAnswer('4.5')).toBeNull();
    expect(parseAnswer('abc')).toBeNull();
    expect(parseAnswer('12a')).toBeNull();
  });
});
