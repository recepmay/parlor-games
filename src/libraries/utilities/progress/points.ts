import type { Level, Outcome } from '@/types/game';

import { GAME_LENGTHS, type GameLength } from '@/libraries/constants/game-lengths';
import { CATEGORIES, type Category, GAMES, type GameSlug } from '@/libraries/constants/games';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { isObject } from '@/libraries/utilities/data/type-guards';

export const POINTS_KEY = 'bentolino:points';

/** After this many results with points in one day, a game brings no more until tomorrow. */
export const PAID_RESULTS_PER_DAY = 5;

/** What a win on Easy is worth. Every other value follows from it. */
export const BASE_POINTS: Readonly<Record<GameLength, number>> = {
  chance: 5,
  long: 30,
  quick: 10,
  standard: 20,
};

export const LEVEL_FACTORS: Readonly<Record<Level, number>> = {
  easy: 1,
  hard: 3,
  medium: 2,
  veryEasy: 0.5,
  veryHard: 4,
};

/** A game without levels counts as Medium, and another person as a hard opponent. */
const FACTOR_WITHOUT_LEVELS = LEVEL_FACTORS.medium;
const ONLINE_FACTOR = LEVEL_FACTORS.hard;

/** The games with a grid whose size can be chosen. Their result says how big it was. */
const GRID_SIZE_SLUGS: readonly GameSlug[] = [
  'arrows',
  'kings',
  'grid-recall',
  'shikaku',
  'train-tracks',
];

export const hasGridSizes = (slug: GameSlug): boolean => GRID_SIZE_SLUGS.includes(slug);

/** What each step above the smallest grid adds. */
const SIZE_STEP_BONUS = 0.25;

const DAILY_FACTOR = 2;
const ASSISTED_FACTOR = 0.5;

const OUTCOME_FACTORS: Readonly<Record<Outcome, number>> = { draw: 0.5, lose: 0, win: 1 };

export interface EarnedPoints {
  /** What this result brought. */
  gained: number;
  /** The player level that was reached with it, or null when it stayed the same. */
  newLevel: null | number;
}

/** Everything that decides what a win is worth. */
export interface MatchTerms {
  /** Won with hints or after taking a move back. */
  isAssisted?: boolean;
  /** The first time a daily game of the day is finished. */
  isDaily?: boolean;
  /** Against people in a room. */
  isOnline?: boolean;
  /** Null for a game that is always equally hard. */
  level: Level | null;
  /** How many steps the chosen grid is above the smallest one. */
  sizeStep?: number;
  slug: GameSlug;
}

export interface PlayerLevel {
  level: number;
  /** From 0 to 1: how far it is to the next level. */
  progress: number;
  /** Points still missing for the next level. */
  remaining: number;
}

export type PointsByCategory = Readonly<Record<Category, number>>;

export type PointsByGame = Readonly<Partial<Record<GameSlug, number>>>;

/** What is kept on the device. */
export interface PointsLedger {
  byGame: PointsByGame;
  /** The day the results below were made, such as `2026-12-24`. */
  dayKey: string;
  paidToday: Readonly<Partial<Record<GameSlug, number>>>;
}

const EMPTY_LEDGER: PointsLedger = { byGame: {}, dayKey: '', paidToday: {} };

export function winValue({ isDaily, isOnline, level, sizeStep = 0, slug }: MatchTerms): number {
  const levelFactor = isOnline
    ? ONLINE_FACTOR
    : level === null
      ? FACTOR_WITHOUT_LEVELS
      : LEVEL_FACTORS[level];

  const sizeFactor = 1 + sizeStep * SIZE_STEP_BONUS;

  return Math.round(
    BASE_POINTS[GAME_LENGTHS[slug]] * levelFactor * sizeFactor * (isDaily ? DAILY_FACTOR : 1)
  );
}

export const pointsFor = (outcome: Outcome, terms: MatchTerms): number =>
  Math.round(winValue(terms) * OUTCOME_FACTORS[outcome] * (terms.isAssisted ? ASSISTED_FACTOR : 1));

export const isPaidOut = (ledger: PointsLedger, slug: GameSlug, today: string): boolean =>
  ledger.dayKey === today && (ledger.paidToday[slug] ?? 0) >= PAID_RESULTS_PER_DAY;

/** Adds the points of a finished match to what is kept on this device. Points are never lost. */
export function earnPoints(outcome: Outcome, terms: MatchTerms, today: string): EarnedPoints {
  const ledger = parseLedger(readStoredText(POINTS_KEY));
  const { slug } = terms;
  const gained = isPaidOut(ledger, slug, today) ? 0 : pointsFor(outcome, terms);
  if (gained === 0) return { gained, newLevel: null };

  const paidToday = ledger.dayKey === today ? ledger.paidToday : {};

  const next: PointsLedger = {
    byGame: { ...ledger.byGame, [slug]: (ledger.byGame[slug] ?? 0) + gained },
    dayKey: today,
    paidToday: { ...paidToday, [slug]: (paidToday[slug] ?? 0) + 1 },
  };

  writeStoredText(POINTS_KEY, JSON.stringify(next));

  const { level: earlierLevel } = playerLevelOf(totalOf(ledger.byGame));
  const { level } = playerLevelOf(totalOf(next.byGame));

  return { gained, newLevel: level > earlierLevel ? level : null };
}

const sumOf = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0);

export const totalOf = (points: PointsByCategory | PointsByGame): number =>
  sumOf(Object.values(points));

export function pointsByCategory(points: PointsByGame): PointsByCategory {
  const pointsIn = (category: Category) =>
    sumOf(GAMES.filter((game) => game.category === category).map(({ slug }) => points[slug] ?? 0));

  return Object.fromEntries(CATEGORIES.map((category) => [category, pointsIn(category)])) as Record<
    Category,
    number
  >;
}

/** The first levels come quickly. Every next one takes 50 points more than the one before. */
export const pointsAtLevel = (level: number): number =>
  100 * (level - 1) + 25 * (level - 1) * (level - 2);

export function playerLevelOf(total: number): PlayerLevel {
  let level = 1;
  while (total >= pointsAtLevel(level + 1)) level += 1;
  const start = pointsAtLevel(level);
  const end = pointsAtLevel(level + 1);

  return { level, progress: (total - start) / (end - start), remaining: end - total };
}

const keepCounts = (value: unknown): Partial<Record<GameSlug, number>> =>
  isObject(value)
    ? Object.fromEntries(
        Object.entries(value).filter(
          ([slug, count]) =>
            slug in GAME_LENGTHS && Number.isSafeInteger(count) && Number(count) > 0
        )
      )
    : {};

/** Storage can hold anything, so everything in it is checked. */
export function parseLedger(text: string): PointsLedger {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isObject(parsed)) return EMPTY_LEDGER;

    return {
      byGame: keepCounts(parsed.byGame),
      dayKey: typeof parsed.dayKey === 'string' ? parsed.dayKey : '',
      paidToday: keepCounts(parsed.paidToday),
    };
  } catch {
    return EMPTY_LEDGER;
  }
}
