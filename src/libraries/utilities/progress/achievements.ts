import type { IconName } from '@/libraries/constants/icons';

import { CATEGORIES, type Category, GAMES } from '@/libraries/constants/games';
import { readStoredText } from '@/libraries/utilities/browser/stored-text';

import { ACTIVITY_KEY, parseActivity } from './activity';
import {
  DAILY_DONE_KEY,
  DAILY_SCORES_KEY,
  dayKeyOf,
  parseDailyDone,
  parseDailyScores,
  streakOf,
} from './daily-challenge';
import { type PlayedGame, readPlayedGames, readStarCount } from './play-data';
import { parseLedger, playerLevelOf, POINTS_KEY, totalOf } from './points';
import { FRIENDS_KEY, parseFriends } from './scorecard';
import { MAX_STARS, parseStars, STARS_KEY } from './stars';

/** Everything the achievements are measured by. All of it is kept for other reasons already. */
export interface Accomplishments {
  /** Most wins one after another in one game. */
  bestWinRow: number;
  /** Days on which at least one daily game was finished. */
  dailyDays: number;
  dailyStreak: number;
  friends: number;
  fullDailyDays: number;
  games: readonly PlayedGame[];
  /** Games with all three stars, so won on the highest level. */
  masteredGames: number;
  playerLevel: number;
  stars: number;
}

interface AchievementRule {
  icon: IconName;
  id: string;
  measure: (accomplishments: Accomplishments) => number;
  target: number;
}

const wonGames = ({ games }: Accomplishments) => games.filter(({ record }) => record.win > 0);

const winsOf = ({ games }: Accomplishments) =>
  games.reduce((sum, { record }) => sum + record.win, 0);

const winsIn =
  (category: Category) =>
  (all: Accomplishments): number =>
    wonGames(all).filter(({ game }) => game.category === category).length;

/** From the first evening to a long time. The names are in `achievements` in the texts. */
export const ACHIEVEMENTS = [
  { icon: 'trophy', id: 'firstWin', measure: winsOf, target: 1 },
  {
    icon: 'shuffle',
    id: 'allRounder',
    measure: (all) => new Set(wonGames(all).map(({ game }) => game.category)).size,
    target: CATEGORIES.length,
  },
  { icon: 'search', id: 'explorer', measure: ({ games }) => games.length, target: 25 },
  { icon: 'daily', id: 'fullDay', measure: ({ fullDailyDays }) => fullDailyDays, target: 1 },
  { icon: 'crown', id: 'master', measure: ({ masteredGames }) => masteredGames, target: 5 },
  { icon: 'favourite', id: 'regular', measure: ({ dailyDays }) => dailyDays, target: 10 },
  { icon: 'pic-star', id: 'starCollector', measure: ({ stars }) => stars, target: 50 },
  { icon: 'check', id: 'winner', measure: winsOf, target: 100 },
  { icon: 'pic-bolt', id: 'hotStreak', measure: ({ bestWinRow }) => bestWinRow, target: 5 },
  { icon: 'pic-flame', id: 'faithful', measure: ({ dailyStreak }) => dailyStreak, target: 7 },
  { icon: 'pic-heart', id: 'goodCompany', measure: ({ friends }) => friends, target: 1 },
  { icon: 'pic-gem', id: 'highFlyer', measure: ({ playerLevel }) => playerLevel, target: 10 },
  { icon: 'five-letters', id: 'wordsmith', measure: winsIn('word'), target: 5 },
  { icon: 'kings', id: 'thinker', measure: winsIn('brain'), target: 15 },
  { icon: 'reaction-test', id: 'quickHands', measure: winsIn('quick'), target: 10 },
  { icon: 'map-hunt', id: 'traveller', measure: winsIn('world'), target: 4 },
  { icon: 'trivia-quiz', id: 'quizzer', measure: winsIn('trivia'), target: 5 },
  { icon: 'high-card', id: 'mindReader', measure: winsIn('bluff'), target: 3 },
  {
    icon: 'pic-anchor',
    id: 'everything',
    measure: ({ games }) => games.length,
    target: GAMES.length,
  },
  { icon: 'pic-sun', id: 'starChampion', measure: ({ stars }) => stars, target: 150 },
  { icon: 'pic-crown', id: 'champion', measure: winsOf, target: 500 },
] as const satisfies readonly AchievementRule[];

export interface Achievement {
  /** Never more than the target. */
  count: number;
  icon: IconName;
  id: AchievementId;
  isReached: boolean;
  target: number;
}

export type AchievementId = (typeof ACHIEVEMENTS)[number]['id'];

export const measureAchievements = (all: Accomplishments): readonly Achievement[] =>
  ACHIEVEMENTS.map(({ icon, id, measure, target }) => {
    const count = Math.min(measure(all), target);

    return { count, icon, id, isReached: count === target, target };
  });

/** Reads this device. Only for the browser. */
export function readAchievements(today: string = dayKeyOf(new Date())): readonly Achievement[] {
  const scoreDays = Object.keys(parseDailyScores(readStoredText(DAILY_SCORES_KEY)));
  const doneDays = parseDailyDone(readStoredText(DAILY_DONE_KEY));

  const isFullDay = (dayKey: string) =>
    doneDays[dayKey]?.word !== undefined && doneDays[dayKey].puzzle !== undefined;

  const { winRows } = parseActivity(readStoredText(ACTIVITY_KEY));
  const { byGame } = parseLedger(readStoredText(POINTS_KEY));
  const { level } = playerLevelOf(totalOf(byGame));

  return measureAchievements({
    bestWinRow: Math.max(0, ...Object.values(winRows).map(({ best }) => best)),
    dailyDays: new Set([...scoreDays, ...Object.keys(doneDays)]).size,
    dailyStreak: streakOf([...scoreDays, ...Object.keys(doneDays)], today),
    friends: parseFriends(readStoredText(FRIENDS_KEY)).length,
    fullDailyDays: scoreDays.filter(isFullDay).length,
    games: readPlayedGames(),
    masteredGames: Object.values(parseStars(readStoredText(STARS_KEY))).filter(
      (count) => count === MAX_STARS
    ).length,
    // Everybody starts at level 1, which is nothing to celebrate yet.
    playerLevel: level === 1 ? 0 : level,
    stars: readStarCount(),
  });
}
