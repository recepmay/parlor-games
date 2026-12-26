import { describe, expect, it } from 'vitest';

import { formatDay, formatMonth, formatShortDay, formatWeekdays } from './dates';

describe('dates', () => {
  it('writes days and months in words', () => {
    expect(formatDay('2026-12-24')).toMatch(/^Thursday,? 24 December$/);
    expect(formatShortDay('2026-12-24')).toBe('24 Dec');
    expect(formatMonth('2026-12')).toBe('December 2026');
    expect(formatWeekdays()).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
  });
});
