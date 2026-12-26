import type { GameResult } from '@/types/game';
import type { Roster } from '@/types/players';

import { isObject } from '@/libraries/utilities/data/type-guards';

import { dayKeyOf } from './daily-challenge';

/** Only on this device, and only until the next day: it is about people who sit together now. */
export const TABLE_SCORE_KEY = 'bentolino:table-score';
/** An evening of games does not end at midnight. */
const HOUR_OF_NEW_DAY = 5;

export interface TableScore {
  /** The day of the evening, as in `2026-12-26`. */
  day: string;
  draws: number;
  names: readonly string[];
  /** Matches won, in the order of the names. */
  wins: readonly number[];
}

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0;

export const eveningOf = (now: Date): string =>
  dayKeyOf(new Date(now.getTime() - HOUR_OF_NEW_DAY * 3_600_000));

/** Storage can hold anything, so everything is checked. */
export function parseTableScore(text: string): null | TableScore {
  try {
    const value: unknown = JSON.parse(text);
    if (!isObject(value)) return null;
    const { day, draws, names, wins } = value;
    if (typeof day !== 'string' || !isCount(draws)) return null;
    if (!Array.isArray(names) || !names.every((name) => typeof name === 'string')) return null;
    if (!Array.isArray(wins) || wins.length !== names.length || !wins.every(isCount)) return null;

    return { day, draws, names, wins };
  } catch {
    return null;
  }
}

/** The score so far of exactly these people, today. For others it starts again. */
export function tableScoreOf(
  text: string,
  names: readonly string[],
  now: Date = new Date()
): TableScore {
  const kept = parseTableScore(text);
  const day = eveningOf(now);

  const isSame =
    kept?.day === day &&
    kept.names.length === names.length &&
    kept.names.every((name, position) => name === names[position]);

  return isSame ? kept : { day, draws: 0, names, wins: names.map(() => 0) };
}

/** The place at the table of who won. Null is a draw, and undefined that the result does not say. */
export function winnerOf(result: GameResult, roster: Roster): null | number | undefined {
  const { winnerPosition } = result;

  if (winnerPosition !== undefined)
    return winnerPosition === null || winnerPosition < roster.length ? winnerPosition : undefined;

  if (result.standings) {
    const winners = result.standings.filter(({ rank }) => rank === 1);
    if (winners.length !== 1) return null;
    const position = roster.findIndex(({ id }) => id === winners[0]?.seatId);

    return position === -1 ? undefined : position;
  }

  if (result.outcome === 'draw') return null;
  if (roster.length !== 2) return undefined;

  return result.outcome === 'win' ? 0 : 1;
}

export const withWinner = (score: TableScore, winner: null | number): TableScore =>
  winner === null
    ? { ...score, draws: score.draws + 1 }
    : {
        ...score,
        wins: score.wins.map((count, position) => (position === winner ? count + 1 : count)),
      };

export const matchCountOf = ({ draws, wins }: TableScore): number =>
  wins.reduce((total, count) => total + count, draws);
