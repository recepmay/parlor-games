import type { Outcome } from '@/types/game';

import { type GameSlug, isGameSlug } from '@/libraries/constants/games';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { isObject } from '@/libraries/utilities/data/type-guards';

import { DAY_KEY_PATTERN, dayKeyOf, shiftDay } from './daily-challenge';

export const ACTIVITY_KEY = 'bentolino:activity';

/** More than a year, so that a calendar never has to be cut off. */
const MAX_DAYS = 400;
const MAX_LATEST = 20;

const OUTCOMES: readonly Outcome[] = ['draw', 'lose', 'win'];

/** What was played when, on this device. */
export interface Activity {
  /** Finished games and wins by day. */
  days: Readonly<Record<string, DayActivity>>;
  /** The games finished last, newest first. */
  latest: readonly FinishedGame[];
  /** Wins one after another, by game. */
  winRows: Readonly<Partial<Record<GameSlug, WinRow>>>;
}

export interface DayActivity {
  played: number;
  won: number;
}

export interface FinishedGame {
  dayKey: string;
  outcome: Outcome;
  slug: GameSlug;
}

export interface WinRow {
  best: number;
  now: number;
}

const NO_WINS: WinRow = { best: 0, now: 0 };

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0;

const isDayActivity = (value: unknown): value is DayActivity =>
  isObject(value) && isCount(value.played) && isCount(value.won);

const isWinRow = (value: unknown): value is WinRow =>
  isObject(value) && isCount(value.best) && isCount(value.now);

const isFinishedGame = (value: unknown): value is FinishedGame =>
  isObject(value) &&
  typeof value.dayKey === 'string' &&
  DAY_KEY_PATTERN.test(value.dayKey) &&
  typeof value.slug === 'string' &&
  isGameSlug(value.slug) &&
  OUTCOMES.some((outcome) => outcome === value.outcome);

const entriesOf = (value: unknown) => Object.entries(isObject(value) ? value : {});

/** Storage can hold anything, so everything in it is checked. */
export function parseActivity(text: string): Activity {
  let parsed: unknown = null;

  try {
    parsed = JSON.parse(text);
  } catch {
    // Nothing was kept yet, or it cannot be read.
  }

  const { days, latest, winRows } = isObject(parsed) ? parsed : {};

  return {
    days: Object.fromEntries(
      entriesOf(days).filter(
        (entry): entry is [string, DayActivity] =>
          DAY_KEY_PATTERN.test(entry[0]) && isDayActivity(entry[1])
      )
    ),
    latest: Array.isArray(latest) ? latest.filter(isFinishedGame) : [],
    winRows: Object.fromEntries(
      entriesOf(winRows).filter(
        (entry): entry is [string, WinRow] => isGameSlug(entry[0]) && isWinRow(entry[1])
      )
    ),
  };
}

export const winRowOf = ({ winRows }: Activity, slug: GameSlug): WinRow => winRows[slug] ?? NO_WINS;

/** Adds a finished game. Anything but a win ends a row of wins. */
export function noteFinishedGame(slug: GameSlug, outcome: Outcome, now: Date = new Date()) {
  const activity = parseActivity(readStoredText(ACTIVITY_KEY));
  const dayKey = dayKeyOf(now);
  const day = activity.days[dayKey] ?? { played: 0, won: 0 };
  const row = winRowOf(activity, slug);
  const winsNow = outcome === 'win' ? row.now + 1 : 0;

  const days = {
    ...activity.days,
    [dayKey]: { played: day.played + 1, won: day.won + (outcome === 'win' ? 1 : 0) },
  };

  const next: Activity = {
    days: Object.fromEntries(
      Object.entries(days)
        .toSorted(([first], [second]) => first.localeCompare(second))
        .slice(-MAX_DAYS)
    ),
    latest: [{ dayKey, outcome, slug }, ...activity.latest].slice(0, MAX_LATEST),
    winRows: {
      ...activity.winRows,
      [slug]: { best: Math.max(row.best, winsNow), now: winsNow },
    },
  };

  writeStoredText(ACTIVITY_KEY, JSON.stringify(next));
}

/** The whole weeks up to today, Monday first. Days that are still to come are left out. */
export function recentWeeks(today: string, weekCount: number): readonly (readonly string[])[] {
  const daysSinceMonday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const firstMonday = shiftDay(today, -daysSinceMonday - (weekCount - 1) * 7);

  return Array.from({ length: weekCount }, (_, week) =>
    [0, 1, 2, 3, 4, 5, 6]
      .map((day) => shiftDay(firstMonday, week * 7 + day))
      .filter((dayKey) => dayKey <= today)
  );
}

export const sumOfDays = ({ days }: Activity, dayKeys: readonly string[]): DayActivity =>
  dayKeys.reduce(
    (sum, dayKey) => ({
      played: sum.played + (days[dayKey]?.played ?? 0),
      won: sum.won + (days[dayKey]?.won ?? 0),
    }),
    { played: 0, won: 0 }
  );
