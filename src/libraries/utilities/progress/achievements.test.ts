// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { type AchievementId, readAchievements } from './achievements';

const keepRecord = (slug: string, win: number, lose = 0) =>
  window.localStorage.setItem(`bentolino:record:${slug}`, JSON.stringify({ draw: 0, lose, win }));

const achievement = (id: AchievementId) => readAchievements().find((entry) => entry.id === id);

describe('achievements', () => {
  beforeEach(() => window.localStorage.clear());

  it('are all open on a new device', () => {
    expect(readAchievements().every(({ count, isReached }) => count === 0 && !isReached)).toBe(
      true
    );
  });

  it('count wins, and never more than needed', () => {
    keepRecord('nim', 0, 3);
    expect(achievement('firstWin')?.isReached).toBe(false);

    keepRecord('nim', 7);
    expect(achievement('firstWin')).toMatchObject({ count: 1, isReached: true });
    expect(achievement('winner')).toMatchObject({ count: 7, isReached: false });
  });

  it('ask for a win in every category', () => {
    for (const slug of ['nim', 'hangman', 'paddle-duel', 'capitals', 'ballpark'])
      keepRecord(slug, 1);
    expect(achievement('allRounder')).toMatchObject({ count: 5, isReached: false });

    keepRecord('high-card', 1);
    expect(achievement('allRounder')?.isReached).toBe(true);
  });

  it('ask for all three daily games on one day', () => {
    const done = { label: '4/6', won: true };
    window.localStorage.setItem('bentolino:daily', '{"2026-12-24":12}');
    window.localStorage.setItem(
      'bentolino:daily-done',
      JSON.stringify({ '2026-12-23': { puzzle: done, word: done }, '2026-12-24': { word: done } })
    );
    expect(achievement('fullDay')?.isReached).toBe(false);
    expect(achievement('regular')?.count).toBe(2);

    window.localStorage.setItem(
      'bentolino:daily-done',
      JSON.stringify({ '2026-12-24': { puzzle: done, word: done } })
    );
    expect(achievement('fullDay')?.isReached).toBe(true);
  });

  it('count the games with three stars', () => {
    window.localStorage.setItem('bentolino:stars', '{"nim":3,"paddle-duel":2,"reversi":3}');

    expect(achievement('master')?.count).toBe(2);
  });

  it('measure rows of wins, days in a row, friends and categories', () => {
    window.localStorage.setItem(
      'bentolino:activity',
      '{"days":{},"latest":[],"winRows":{"nim":{"best":6,"now":0},"paddle-duel":{"best":2,"now":2}}}'
    );
    window.localStorage.setItem(
      'bentolino:daily',
      '{"2026-12-24":12,"2026-12-23":1,"2026-12-22":1}'
    );
    keepRecord('capitals', 1);
    keepRecord('flag-quiz', 3);
    keepRecord('map-hunt', 0, 1);

    expect(achievement('hotStreak')?.isReached).toBe(true);
    expect(achievement('traveller')?.count).toBe(2);
    expect(readAchievements('2026-12-24').find(({ id }) => id === 'faithful')?.count).toBe(3);
    expect(achievement('goodCompany')?.isReached).toBe(false);
  });
});
