// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { readStoredText } from '@/libraries/utilities/browser/stored-text';

import {
  DAILY_ARCHIVE_KEY,
  daysOfMonth,
  isArchiveDay,
  parseDailyArchive,
  saveArchiveResult,
  shiftMonth,
} from './daily-archive';

const readArchive = () => parseDailyArchive(readStoredText(DAILY_ARCHIVE_KEY));

describe('the archive of daily games', () => {
  beforeEach(() => window.localStorage.clear());

  it('has every day from the first one until yesterday', () => {
    expect(isArchiveDay('2026-12-01', '2026-12-25')).toBe(true);
    expect(isArchiveDay('2026-12-24', '2026-12-25')).toBe(true);
    expect(isArchiveDay('2026-12-25', '2026-12-25')).toBe(false);
    expect(isArchiveDay('2026-11-30', '2026-12-25')).toBe(false);
    expect(isArchiveDay('2026-12-99', '2027-12-25')).toBe(false);
    expect(isArchiveDay('', '2026-12-25')).toBe(false);
  });

  it('keeps the first word and the best score of a day', () => {
    const word = { label: '4/6', won: true };
    saveArchiveResult('2026-12-02', 'word', word);
    saveArchiveResult('2026-12-02', 'word', { label: '1/6', won: true });
    saveArchiveResult('2026-12-02', 'score', { label: '9', won: true });
    saveArchiveResult('2026-12-02', 'score', { label: '30', won: true });
    saveArchiveResult('2026-12-02', 'score', { label: '12', won: true });

    expect(readArchive()).toEqual({
      '2026-12-02': { score: { label: '30', won: true }, word },
    });
  });

  it('knows how a month stands in weeks', () => {
    const { dayKeys, emptyPlaces } = daysOfMonth('2026-12');
    expect(dayKeys).toHaveLength(31);
    // The first of December 2026 is a Tuesday.
    expect(emptyPlaces).toBe(1);
    expect(daysOfMonth('2028-02').dayKeys).toHaveLength(29);
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
  });
});
