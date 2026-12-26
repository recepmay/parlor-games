import { describe, expect, it } from 'vitest';

import {
  checkInput,
  extendSequence,
  PAD_COLORS,
  parseBest,
  SETUPS,
  stepDuration,
} from './pattern-echo.logic';

describe('pattern sequences', () => {
  it('adds exactly one valid pad and keeps the earlier ones', () => {
    let sequence: number[] = [];

    for (let round = 1; round <= 30; round++) {
      const next = extendSequence(sequence);

      expect(next).toHaveLength(round);
      expect(next.slice(0, -1)).toEqual(sequence);
      expect(next.every((pad) => pad >= 0 && pad < PAD_COLORS.length)).toBe(true);
      sequence = next;
    }
  });

  it('has four colours', () => {
    expect(PAD_COLORS).toHaveLength(4);
  });
});

describe('pattern input checking', () => {
  const sequence = [0, 2, 1];

  it('accepts a correct start as partial and a full match as complete', () => {
    expect(checkInput(sequence, [])).toBe('partial');
    expect(checkInput(sequence, [0, 2])).toBe('partial');
    expect(checkInput(sequence, [0, 2, 1])).toBe('complete');
  });

  it('rejects the first wrong pad and anything longer than the sequence', () => {
    expect(checkInput(sequence, [1])).toBe('wrong');
    expect(checkInput(sequence, [0, 2, 3])).toBe('wrong');
    expect(checkInput(sequence, [0, 2, 1, 1])).toBe('wrong');
  });
});

describe('pattern pacing and best score', () => {
  it('speeds up with the level but never below the floor', () => {
    expect(stepDuration('easy', 1)).toBe(SETUPS.easy.stepMs);
    expect(stepDuration('easy', 6)).toBeLessThan(stepDuration('easy', 2));
    expect(stepDuration('hard', 99)).toBe(240);
  });

  it('makes harder levels longer and faster', () => {
    expect(SETUPS.hard.goal).toBeGreaterThan(SETUPS.easy.goal);
    expect(SETUPS.hard.stepMs).toBeLessThan(SETUPS.easy.stepMs);
  });

  it('only trusts a stored best that is a positive whole number', () => {
    expect(parseBest('7')).toBe(7);
    expect(parseBest(null)).toBe(0);
    expect(parseBest('abc')).toBe(0);
    expect(parseBest('-3')).toBe(0);
    expect(parseBest('2.5')).toBe(0);
  });
});
