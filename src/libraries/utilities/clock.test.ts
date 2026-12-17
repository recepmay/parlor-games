import { describe, expect, it } from 'vitest';

import { formatClock } from './clock';

describe('formatClock', () => {
  it('pads seconds and rolls over into minutes', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(9)).toBe('0:09');
    expect(formatClock(75)).toBe('1:15');
    expect(formatClock(3600)).toBe('60:00');
  });

  it('never shows a negative or fractional time', () => {
    expect(formatClock(-4)).toBe('0:00');
    expect(formatClock(5.9)).toBe('0:05');
  });
});
