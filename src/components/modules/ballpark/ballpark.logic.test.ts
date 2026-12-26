import { describe, expect, it } from 'vitest';

import content from '@/locales/en/content/ballpark.json';

import {
  type BallparkQuestion,
  cpuGuess,
  errorOf,
  parseNumber,
  roundWinner,
} from './ballpark.logic';

const quantity: BallparkQuestion = { answer: 1000, kind: 'quantity', prompt: 'q', unit: 'u' };
const year: BallparkQuestion = { answer: 1969, kind: 'year', prompt: 'q', unit: 'year' };

describe('ballpark rules', () => {
  it('parses friendly number input and rejects junk', () => {
    expect(parseNumber('1,234')).toBe(1234);
    expect(parseNumber(' 1 234 ')).toBe(1234);
    expect(parseNumber('12.5')).toBe(12.5);
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
    expect(parseNumber('12abc')).toBeNull();
  });

  it('judges quantities by relative error', () => {
    expect(errorOf('quantity', 500, 1000)).toBeCloseTo(0.5);
    expect(errorOf('quantity', 1500, 1000)).toBeCloseTo(0.5);
    expect(roundWinner(quantity, 900, 1300)).toBe('you');
    expect(roundWinner(quantity, 2000, 700)).toBe('cpu');
  });

  it('judges years by absolute distance', () => {
    expect(errorOf('year', 1960, 1969)).toBe(9);
    expect(roundWinner(year, 1970, 1950)).toBe('you');
  });

  it('calls an equal distance a tie', () => {
    expect(roundWinner(year, 1960, 1978)).toBe('none');
  });

  it('a hard CPU lands closer than an easy one on average', () => {
    const meanError = (difficulty: 'easy' | 'hard') =>
      Array.from({ length: 500 }, () =>
        errorOf('quantity', cpuGuess(quantity, difficulty), 1000)
      ).reduce((sum, value) => sum + value, 0) / 500;

    expect(meanError('hard')).toBeLessThan(meanError('easy'));
  });

  it('never guesses a non-positive quantity', () => {
    for (let index = 0; index < 500; index++) expect(cpuGuess(quantity, 'easy')).toBeGreaterThan(0);
  });

  it('ships well-formed questions', () => {
    expect(content.questions.length).toBeGreaterThanOrEqual(6);
    content.questions.forEach((question) => {
      expect(['quantity', 'year']).toContain(question.kind);
      expect(question.answer).toBeGreaterThan(0);
    });
  });
});
