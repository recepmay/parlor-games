import { describe, expect, it } from 'vitest';

import { acceptsInput, cpuTypingTime, LAUNCH_LEAD, launched, pull } from './catapult.logic';

describe('catapult tug-of-war', () => {
  it('moves one step toward the winner of each word', () => {
    expect(pull(0, 'you')).toBe(1);
    expect(pull(0, 'cpu')).toBe(-1);
    expect(pull(1, 'none')).toBe(1);
  });

  it('never goes past the launch lead', () => {
    expect(pull(LAUNCH_LEAD, 'you')).toBe(LAUNCH_LEAD);
    expect(pull(-LAUNCH_LEAD, 'cpu')).toBe(-LAUNCH_LEAD);
  });

  it('flings the loser once the lead is reached', () => {
    expect(launched(2)).toBeNull();
    expect(launched(LAUNCH_LEAD)).toBe('cpu');
    expect(launched(-LAUNCH_LEAD)).toBe('you');
  });

  it('only accepts keystrokes that continue the word', () => {
    expect(acceptsInput('castle', 'cas')).toBe(true);
    expect(acceptsInput('castle', 'cax')).toBe(false);
    expect(acceptsInput('castle', '')).toBe(true);
  });

  it('a harder CPU types faster on average', () => {
    const averageTypingTime = (difficulty: 'easy' | 'hard') =>
      Array.from({ length: 200 }, () => cpuTypingTime('castle', difficulty)).reduce(
        (sum, value) => sum + value,
        0
      ) / 200;
    expect(averageTypingTime('hard')).toBeLessThan(averageTypingTime('easy'));
  });
});
