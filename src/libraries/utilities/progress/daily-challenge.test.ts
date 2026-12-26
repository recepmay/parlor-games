import { describe, expect, it } from 'vitest';

import { getGame } from '@/libraries/constants/games';

import {
  challengeFor,
  DAILY_GAME_SLUGS,
  dayKeyOf,
  parseDailyDone,
  parseDailyScores,
  streakOf,
  timeUntilTomorrow,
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

describe('the word of the day', () => {
  it('does not come back before every word was used', () => {
    const wordCount = 640;

    const places = Array.from(
      { length: wordCount },
      (_, day) => challengeFor(dayKeyOf(new Date(2026, 11, 23 + day)), 'word').seed % wordCount
    );

    expect(new Set(places).size).toBe(wordCount);
  });
});

describe('the puzzle of the day', () => {
  it('is another kind of puzzle than the day before', () => {
    const slugOn = (day: number) =>
      challengeFor(dayKeyOf(new Date(2026, 11, 23 + day)), 'puzzle').slug;

    for (let day = 0; day < 8; day++) expect(slugOn(day)).not.toBe(slugOn(day + 1));
  });
});

describe('the streak', () => {
  const today = '2027-01-20';

  /** The days before today, by how many days ago they were. */
  const daysAgo = (...counts: number[]) =>
    counts.map((count) => dayKeyOf(new Date(2027, 0, 20 - count)));

  it('counts the days in a row up to today, across a new year', () => {
    expect(streakOf(['2026-12-31', '2027-01-01', '2027-01-02'], '2027-01-02')).toBe(3);
  });

  it('is not lost before today has been played', () => {
    expect(streakOf(daysAgo(2, 1), today)).toBe(2);
  });

  it('forgives one missed day, which is not counted', () => {
    expect(streakOf(daysAgo(3, 2, 0), today)).toBe(3);
  });

  it('starts again after two missed days', () => {
    expect(streakOf(daysAgo(4, 3, 0), today)).toBe(1);
    expect(streakOf(daysAgo(4, 3), today)).toBe(0);
  });

  it('forgives a second missed day only after a week of playing', () => {
    expect(streakOf(daysAgo(4, 2, 0), today)).toBe(2);
    expect(streakOf(daysAgo(11, 9, 8, 7, 6, 5, 4, 3, 1, 0), today)).toBe(10);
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

describe('parseDailyDone', () => {
  it('keeps only finished daily games', () => {
    const word = { label: '4/6', share: '🔵', won: true };

    expect(
      parseDailyDone(
        JSON.stringify({ '2026-12-23': { puzzle: { label: 3 }, word }, nonsense: { word } })
      )
    ).toEqual({ '2026-12-23': { word } });
    for (const text of ['', '{', '[1]', 'null']) expect(parseDailyDone(text)).toEqual({});
  });
});

describe('timeUntilTomorrow', () => {
  it('counts to midnight where the person is', () => {
    expect(timeUntilTomorrow(new Date(2026, 11, 23, 18, 45))).toEqual({ hours: 5, minutes: 15 });
    expect(timeUntilTomorrow(new Date(2026, 11, 23, 23, 59, 30))).toEqual({ hours: 0, minutes: 1 });
  });
});
