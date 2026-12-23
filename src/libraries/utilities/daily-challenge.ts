import type { GameSlug } from '@/libraries/constants/games';

/**
 * The games of the daily challenge: played for a score, with a course that a seed repeats exactly.
 * Neighbours in the list are different kinds of game, because it is gone through in this order.
 */
export const DAILY_GAME_SLUGS = [
  'flappy-bird',
  'falling-colors',
  'cross-the-road',
  'space-invaders',
  'helicopter-escape',
  'catch-it',
  'piano-tiles',
  'pac-man',
  'color-switch',
  'target-hunter',
  'endless-jumper',
  'dino-runner',
] as const satisfies readonly GameSlug[];

/** Day number 1. */
const FIRST_DAY_KEY = '2026-12-23';
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface DailyChallenge {
  number: number;
  seed: number;
  slug: (typeof DAILY_GAME_SLUGS)[number];
}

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

/** What everybody plays on a day. The day alone decides it, so no server is needed. */
export function challengeFor(dayKey: string): DailyChallenge {
  const dayCount = dayCountOf(dayKey);
  const number = dayCount - dayCountOf(FIRST_DAY_KEY) + 1;
  const place =
    (((number - 1) % DAILY_GAME_SLUGS.length) + DAILY_GAME_SLUGS.length) % DAILY_GAME_SLUGS.length;
  return {
    number,
    // Spread out, so that neighbouring days do not get alike courses.
    seed: Math.imul(dayCount, 0x9e3779b1) >>> 0,
    slug: DAILY_GAME_SLUGS[place] ?? DAILY_GAME_SLUGS[0],
  };
}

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

/** How many days in a row were played. Today does not break the row while it can still be played. */
export function streakOf(scores: DailyScores, today: string): number {
  const playedDays = new Set(Object.keys(scores).map(dayCountOf));
  const todayCount = dayCountOf(today);
  let day = playedDays.has(todayCount) ? todayCount : todayCount - 1;
  let streak = 0;
  while (playedDays.has(day)) {
    streak += 1;
    day -= 1;
  }
  return streak;
}
