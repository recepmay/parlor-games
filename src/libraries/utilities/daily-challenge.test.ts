import { describe, expect, it } from 'vitest';

import { getGame } from '@/libraries/constants/games';

import {
  challengeFor,
  DAILY_GAME_SLUGS,
  dayKeyOf,
  parseDailyScores,
  streakOf,
} from './daily-challenge';

describe('the daily challenge', () => {
  it('is named after the day where the person is, not in London', () => {
    expect(dayKeyOf(new Date(2026, 11, 23, 0, 5))).toBe('2026-12-23');
    expect(dayKeyOf(new Date(2027, 0, 3, 23, 55))).toBe('2027-01-03');
  });

  it('is the same for everybody on one day', () => {
    expect(challengeFor('2026-12-23')).toEqual(challengeFor('2026-12-23'));
    expect(challengeFor('2026-12-23').seed).not.toBe(challengeFor('2026-12-24').seed);
  });

  it('counts the days from the first one', () => {
    expect(challengeFor('2026-12-23').number).toBe(1);
    expect(challengeFor('2027-01-01').number).toBe(10);
  });

  it('goes through all the games before one comes back', () => {
    const slugs = DAILY_GAME_SLUGS.map(
      (_, day) => challengeFor(dayKeyOf(new Date(2026, 11, 23 + day))).slug
    );

    expect(new Set(slugs).size).toBe(DAILY_GAME_SLUGS.length);
    expect(challengeFor(dayKeyOf(new Date(2026, 11, 23 + slugs.length))).slug).toBe(slugs[0]);
  });

  it('only uses games that are played for a score and can repeat a course', () => {
    for (const slug of DAILY_GAME_SLUGS) expect(getGame(slug)?.scoreRanking, slug).toBeDefined();
  });

  it('survives a clock that is set before the first day', () => {
    expect(getGame(challengeFor('2020-01-01').slug)).toBeDefined();
  });
});

describe('the streak', () => {
  const today = '2027-01-02';

  it('counts the days in a row up to today, across a new year', () => {
    expect(streakOf({ '2026-12-31': 4, '2027-01-01': 0, '2027-01-02': 9 }, today)).toBe(3);
  });

  it('is not lost before today has been played', () => {
    expect(streakOf({ '2026-12-31': 4, '2027-01-01': 1 }, today)).toBe(2);
  });

  it('starts again after a day was missed', () => {
    expect(streakOf({ '2026-12-30': 4, '2026-12-31': 4 }, today)).toBe(0);
    expect(streakOf({ '2026-12-31': 4, '2027-01-02': 4 }, today)).toBe(1);
  });
});

describe('parseDailyScores', () => {
  it('keeps only days with a score', () => {
    expect(
      parseDailyScores('{"2026-12-23":7,"nonsense":3,"2026-12-24":"9","2026-12-25":-1}')
    ).toEqual({
      '2026-12-23': 7,
    });
    for (const text of ['', '{', '[1]', 'null']) expect(parseDailyScores(text)).toEqual({});
  });
});
