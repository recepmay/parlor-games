import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';

import {
  DAILY_KINDS,
  type DailyDone,
  type DailyKind,
  DAY_KEY_PATTERN,
  parseDoneDays,
} from './daily-challenge';

/** Daily games that were played on a later day. They are kept apart, because they add no days in a row. */
export const DAILY_ARCHIVE_KEY = 'bentolino:daily-archive';

/** The oldest day that can still be played. */
export const FIRST_ARCHIVE_DAY = '2026-12-01';

export const parseDailyArchive = (text: string) => parseDoneDays(text, DAILY_KINDS);

export const isArchiveDay = (dayKey: string, today: string): boolean =>
  DAY_KEY_PATTERN.test(dayKey) &&
  !Number.isNaN(Date.parse(dayKey)) &&
  dayKey >= FIRST_ARCHIVE_DAY &&
  dayKey < today;

const scoreOf = (done: DailyDone | undefined) => Number(done?.label ?? -1);

/** The first word and puzzle of a day count, and the best score. */
export function saveArchiveResult(dayKey: string, kind: DailyKind, done: DailyDone) {
  const days = parseDailyArchive(readStoredText(DAILY_ARCHIVE_KEY));
  const earlier = days[dayKey]?.[kind];
  if (earlier && (kind !== 'score' || scoreOf(earlier) >= scoreOf(done))) return;

  writeStoredText(
    DAILY_ARCHIVE_KEY,
    JSON.stringify({ ...days, [dayKey]: { ...days[dayKey], [kind]: done } })
  );
}

/** A month such as `2026-12`. */
export const monthOf = (dayKey: string): string => dayKey.slice(0, 7);

/** All days of a month, and how many places are empty before the first one in weeks from Monday. */
export function daysOfMonth(month: string): { dayKeys: readonly string[]; emptyPlaces: number } {
  const [year = 0, number = 1] = month.split('-').map(Number);
  const dayCount = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const firstWeekday = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();

  return {
    dayKeys: Array.from(
      { length: dayCount },
      (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`
    ),
    emptyPlaces: (firstWeekday + 6) % 7,
  };
}

export function shiftMonth(month: string, count: number): string {
  const [year = 0, number = 1] = month.split('-').map(Number);

  return new Date(Date.UTC(year, number - 1 + count, 1)).toISOString().slice(0, 7);
}
