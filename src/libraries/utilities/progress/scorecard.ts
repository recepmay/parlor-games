import { CATEGORIES, type Category } from '@/libraries/constants/games';
import { isObject, isText } from '@/libraries/utilities/data/type-guards';
import { stripUnsafeCharacters } from '@/libraries/utilities/online/text-safety';

import { type PointsByCategory, totalOf } from './points';
import { findPicture, type ProfilePicture } from './profile';

export const FRIENDS_KEY = 'bentolino:friends';
export const PLAYER_ID_KEY = 'bentolino:player-id';

const SCOREBOARD_PATH = '/scoreboard/';
const LARGEST_POINTS = 9_999_999;
const LONGEST_NAME = 20;
const MOST_FRIENDS = 30;
const ID_PATTERN = /^[a-z0-9]{8,32}$/;
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** A scorecard somebody sent, and the day it was added here. */
export interface Friend extends Scorecard {
  dayKey: string;
}

/** One line of the scoreboard. People with equal points share a rank. */
export interface RankedPlayer {
  /** Left out for the person whose device this is. */
  friend?: Friend;
  points: number;
  rank: number;
}

export type ScoreboardFilter = 'all' | Category;

/** The points of one person. It fits in a link, so no server is needed to compare. */
export interface Scorecard {
  /** Belongs to one browser, so that a newer card takes the place of the older one. */
  id: string;
  /** Empty when the sender gave none. */
  name: string;
  picture?: ProfilePicture;
  points: PointsByCategory;
}

export const createPlayerId = (): string => crypto.randomUUID().replaceAll('-', '');

/** Storage can hold anything, so every card is checked again. */
export function parseFriends(text: string): readonly Friend[] {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) return [];

    return parsed.flatMap((entry: unknown) => {
      const card = checkCard(entry);
      if (!card || !isObject(entry)) return [];
      const { dayKey } = entry;

      return isText(dayKey) && DAY_KEY_PATTERN.test(dayKey) ? [{ ...card, dayKey }] : [];
    });
  } catch {
    return [];
  }
}

/** Reads the address of a scorecard. Anybody can write one, so everything in it is checked. */
export function readScorecard(search: string): null | Scorecard {
  const query = new URLSearchParams(search);
  const values = (query.get('points') ?? '').split('.');
  const areNumbers = values.every((value) => /^\d{1,7}$/.test(value));
  if (!areNumbers || values.length !== CATEGORIES.length) return null;

  return checkCard({
    id: query.get('from'),
    name: query.get('name') ?? '',
    picture: query.get('picture'),
    points: Object.fromEntries(
      CATEGORIES.map((category, place) => [category, Number(values[place])])
    ),
  });
}

export function scorecardHref({ id, name, picture, points }: Scorecard): string {
  const query = new URLSearchParams({
    from: id,
    ...(name && { name }),
    ...(picture && { picture }),
    points: CATEGORIES.map((category) => points[category]).join('.'),
  });

  return `${SCOREBOARD_PATH}?${query.toString()}`;
}

/** The newest card comes first, and the oldest goes when there are too many. */
export const withFriend = (friends: readonly Friend[], added: Friend): readonly Friend[] =>
  [added, ...friends.filter((friend) => friend.id !== added.id)].slice(0, MOST_FRIENDS);

export const pointsUnder = (points: PointsByCategory, filter: ScoreboardFilter): number =>
  filter === 'all' ? totalOf(points) : points[filter];

/** Everybody on the scoreboard, best first. At equal points you come before your friends. */
export function rankPlayers(
  ownPoints: PointsByCategory,
  friends: readonly Friend[],
  filter: ScoreboardFilter
): readonly RankedPlayer[] {
  const players = [
    { points: pointsUnder(ownPoints, filter) },
    ...friends.map((friend) => ({ friend, points: pointsUnder(friend.points, filter) })),
  ].toSorted((first, second) => second.points - first.points);

  return players.map((player) => ({
    ...player,
    rank: players.findIndex(({ points }) => points === player.points) + 1,
  }));
}

function checkCard(value: unknown): null | Scorecard {
  if (!isObject(value) || !isObject(value.points)) return null;
  const { id, name, points } = value;
  const picture = findPicture(value.picture);
  if (!isText(id) || !ID_PATTERN.test(id) || !isText(name)) return null;

  const isInRange = (count: unknown) =>
    Number.isInteger(count) && Number(count) >= 0 && Number(count) <= LARGEST_POINTS;

  if (!CATEGORIES.every((category) => isInRange(points[category]))) return null;

  return {
    id,
    name: stripUnsafeCharacters(name).trim().slice(0, LONGEST_NAME),
    ...(picture && { picture }),
    points: Object.fromEntries(
      CATEGORIES.map((category) => [category, points[category]])
    ) as Record<Category, number>,
  };
}
