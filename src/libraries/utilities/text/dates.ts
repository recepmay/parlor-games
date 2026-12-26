/** Days are kept as texts such as `2026-12-24`, and shown in words. */

const LOCALE = 'en-GB';

const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: 'UTC' });

const LONG_DAY = formatter({ day: 'numeric', month: 'long', weekday: 'long' });
const SHORT_DAY = formatter({ day: 'numeric', month: 'short' });
const LONG_MONTH = formatter({ month: 'long', year: 'numeric' });
const SHORT_WEEKDAY = formatter({ weekday: 'short' });

/** A Monday, to count the days of the week from. */
const SOME_MONDAY = Date.UTC(2026, 11, 21);
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;

/** Such as "Thursday 24 December". */
export const formatDay = (dayKey: string): string => LONG_DAY.format(new Date(dayKey));

/** Such as "24 Dec". */
export const formatShortDay = (dayKey: string): string => SHORT_DAY.format(new Date(dayKey));

/** Such as "December 2026", for a month like `2026-12`. */
export const formatMonth = (month: string): string => LONG_MONTH.format(new Date(`${month}-01`));

/** Mon to Sun. */
export const formatWeekdays = (): readonly string[] =>
  [0, 1, 2, 3, 4, 5, 6].map((day) =>
    SHORT_WEEKDAY.format(new Date(SOME_MONDAY + day * DAY_MILLISECONDS))
  );
