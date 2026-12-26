import { describe, expect, it } from 'vitest';

import { compareScores, leadOf } from './outcome';

describe('compareScores', () => {
  it('lets the higher score win, and calls equal scores a draw', () => {
    expect(compareScores(12, 9)).toBe('win');
    expect(compareScores(5, 9)).toBe('lose');
    expect(compareScores(9, 9)).toBe('draw');
  });
});

describe('leadOf', () => {
  it('names the side with the higher score, and nobody when they are level', () => {
    expect(leadOf(12, 9)).toBe('you');
    expect(leadOf(5, 9)).toBe('cpu');
    expect(leadOf(9, 9)).toBe('neutral');
  });
});
