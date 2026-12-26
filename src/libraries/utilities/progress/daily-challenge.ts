import type { GameSlug } from '@/libraries/constants/games';

import { isObject } from '@/libraries/utilities/data/type-guards';

/** Where the best score of each day is kept, and the finished words and puzzles. */
export const DAILY_SCORES_KEY = 'bentolino:daily';
export const DAILY_DONE_KEY = 'bentolino:daily-done';

/** Three small games every day, each for another mood. */
export const DAILY_KINDS = ['word', 'puzzle', 'score'] as const;
export type DailyKind = (typeof DAILY_KINDS)[number];

/** Puzzles that are made from a seed, have a solution everybody can find and take a few minutes. */
const DAILY_PUZZLE_SLUGS = [
  'kings',
  'train-tracks',
  'shikaku',
  'arrows',
] as const satisfies readonly GameSlug[];

/**
 * The score games of the daily challenge: played for a score, with a course that a seed repeats exactly.
 * Neighbours in the list are different kinds of game, because it is gone through in this order.
 */
export const DAILY_GAME_SLUGS = [
  'gap-glider',
  'falling-colors',
  'busy-crossing',
  'saucer-storm',
  'helicopter-escape',
  'catch-it',
  'tap-the-tiles',
  'crumb-chase',
  'color-gates',
  'target-hunter',
  'endless-jumper',
  'desert-dash',
] as const satisfies readonly GameSlug[];

/** Day number 1. */
export const FIRST_DAY_KEY = '2026-12-23';
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
export const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Goes through the list of words in a scattered order. It shares no factor with their number. */
const WORD_STEP = 997;

/** A missed day is forgiven when at least this many days were played since the last one. */
const PLAYED_DAYS_PER_REST_DAY = 7;

export interface DailyChallenge {
  number: number;
  seed: number;
  slug: GameSlug;
}

/** How the word or the puzzle of a day ended. */
export interface DailyDone {
  /** The result in a few characters, such as "4/6" or "1:23". */
  label: string;
  /** Rows of coloured squares that show how it went without giving anything away. */
  share?: string;
  won: boolean;
}

/** The finished word and puzzle of each day. The score game has its own list, see `DailyScores`. */
export type DailyDoneDays = Readonly<
  Record<string, Readonly<Partial<Record<'puzzle' | 'word', DailyDone>>>>
>;

/** The best score of each day that was played, by day key. */
export type DailyScores = Readonly<Record<string, number>>;

/** A calendar day where the person is, such as `2026-12-23`. */
export function dayKeyOf(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}

/** Days are counted in UTC, where every day has the same length. */
const dayCountOf = (dayKey: string): number =>
  Math.round(Date.parse(`${dayKey}T00:00:00Z`) / DAY_MILLISECONDS);

/** The day some days later, or earlier when the number is negative. */
export const shiftDay = (dayKey: string, dayCount: number): string =>
  new Date((dayCountOf(dayKey) + dayCount) * DAY_MILLISECONDS).toISOString().slice(0, 10);

/** An entry of a list that is gone through again and again, also for days before the first one. */
const takeTurn = <T>(list: readonly T[], turn: number): T =>
  list[((turn % list.length) + list.length) % list.length] as T;

/** What everybody plays on a day. The day alone decides it, so no server is needed. */
export function challengeFor(dayKey: string, kind: DailyKind = 'score'): DailyChallenge {
  const dayCount = dayCountOf(dayKey);
  const turn = dayCount - dayCountOf(FIRST_DAY_KEY);
  const number = turn + 1;
  if (kind === 'word') return { number, seed: (dayCount * WORD_STEP) >>> 0, slug: 'five-letters' };

  return {
    number,
    // Spread out, so that neighbouring days do not get alike courses.
    seed: Math.imul(dayCount, 0x9e3779b1) >>> 0,
    slug: takeTurn<GameSlug>(kind === 'puzzle' ? DAILY_PUZZLE_SLUGS : DAILY_GAME_SLUGS, turn),
  };
}

export const parseDailyDone = (text: string): DailyDoneDays =>
  parseDoneDays(text, ['puzzle', 'word']);

/** Storage can hold anything, so every day is checked. */
export function parseDailyScores(text: string): DailyScores {
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([dayKey, score]) => DAY_KEY_PATTERN.test(dayKey) && typeof score === 'number' && score >= 0
      )
    ) as DailyScores;
  } catch {
    return {};
  }
}

/** The finished games of each day, for the kinds that are kept in this way. */
export function parseDoneDays<Kind extends DailyKind>(
  text: string,
  kinds: readonly Kind[]
): Readonly<Record<string, Readonly<Partial<Record<Kind, DailyDone>>>>> {
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    return {};
  }

  if (!isObject(parsed)) return {};

  const days = Object.entries(parsed).flatMap(([dayKey, value]) => {
    if (!DAY_KEY_PATTERN.test(dayKey) || !isObject(value)) return [];

    const done = Object.fromEntries(
      kinds.flatMap((kind) => {
        const entry = parseDone(value[kind]);

        return entry ? [[kind, entry]] : [];
      })
    );

    return Object.keys(done).length > 0
      ? [[dayKey, done as Partial<Record<Kind, DailyDone>>] as const]
      : [];
  });

  return Object.fromEntries(days);
}

/**
 * How many days in a row were played. Today does not break the row while it can still be played, and
 * neither does one missed day a week: a habit should survive a busy day.
 */
export function streakOf(playedDayKeys: readonly string[], today: string): number {
  const playedDays = new Set(playedDayKeys.map(dayCountOf));
  const todayCount = dayCountOf(today);
  let day = playedDays.has(todayCount) ? todayCount : todayCount - 1;
  let streak = 0;
  let playedSinceRestDay = PLAYED_DAYS_PER_REST_DAY;

  for (;;) {
    if (playedDays.has(day)) {
      streak += 1;
      playedSinceRestDay += 1;
    } else if (playedDays.has(day - 1) && playedSinceRestDay >= PLAYED_DAYS_PER_REST_DAY) {
      playedSinceRestDay = 0;
    } else {
      return streak;
    }

    day -= 1;
  }
}

/** How long the games of today are still there, rounded up to a minute. */
export function timeUntilTomorrow(now: Date): { hours: number; minutes: number } {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const minutes = Math.ceil((tomorrow.getTime() - now.getTime()) / 60_000);

  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

function parseDone(value: unknown): DailyDone | null {
  if (!isObject(value) || typeof value.label !== 'string' || typeof value.won !== 'boolean') {
    return null;
  }

  return {
    label: value.label,
    ...(typeof value.share === 'string' && { share: value.share }),
    won: value.won,
  };
}
