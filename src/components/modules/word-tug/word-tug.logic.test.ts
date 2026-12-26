import { describe, expect, it } from 'vitest';

import { acceptsInput, cpuTypingTime, loserAt, pull, WINNING_LEAD } from './word-tug.logic';

describe('tug of war', () => {
  it('moves one step toward the winner of each word', () => {
    expect(pull(0, 'you')).toBe(1);
    expect(pull(0, 'cpu')).toBe(-1);
    expect(pull(1, 'none')).toBe(1);
  });

  it('never goes past the launch lead', () => {
    expect(pull(WINNING_LEAD, 'you')).toBe(WINNING_LEAD);
    expect(pull(-WINNING_LEAD, 'cpu')).toBe(-WINNING_LEAD);
  });

  it('drops the loser in the mud once the lead is reached', () => {
    expect(loserAt(2)).toBeNull();
    expect(loserAt(WINNING_LEAD)).toBe('cpu');
    expect(loserAt(-WINNING_LEAD)).toBe('you');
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
