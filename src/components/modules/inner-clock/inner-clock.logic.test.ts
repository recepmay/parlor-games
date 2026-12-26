import { describe, expect, it } from 'vitest';

import { cpuStopTime, judge, timingError } from './inner-clock.logic';

describe('inner clock rules', () => {
  it('measures error in seconds, early or late', () => {
    expect(timingError(8000, 8)).toBe(0);
    expect(timingError(7400, 8)).toBeCloseTo(0.6);
    expect(timingError(8750, 8)).toBeCloseTo(0.75);
  });

  it('awards the match to whoever wins more rounds', () => {
    expect(judge([0.1, 0.2, 0.9], [0.5, 0.6, 0.3])).toBe('win');
    expect(judge([0.9, 0.9, 0.1], [0.2, 0.3, 0.5])).toBe('lose');
  });

  it('breaks a round tie by total error, and draws when equal', () => {
    // one round each and one tied round: lower total error decides
    expect(judge([0.1, 0.9, 0.4], [0.5, 0.7, 0.4])).toBe('win'); // 1.4 vs 1.6
    expect(judge([0.1, 0.9, 0.4], [0.5, 0.2, 0.4])).toBe('lose'); // 1.4 vs 1.1
    expect(judge([0.5, 0.5, 0.5], [0.5, 0.5, 0.5])).toBe('draw');
  });

  it('the CPU stops near the target on hard', () => {
    const errors = Array.from({ length: 300 }, () => Math.abs(cpuStopTime(10, 'hard') / 1000 - 10));
    expect(errors.reduce((sum, value) => sum + value, 0) / errors.length).toBeLessThan(0.3);
  });
});
