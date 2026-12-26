// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { readStoredText } from '@/libraries/utilities/browser/stored-text';

import {
  ACTIVITY_KEY,
  noteFinishedGame,
  parseActivity,
  recentWeeks,
  sumOfDays,
  winRowOf,
} from './activity';

const readActivity = () => parseActivity(readStoredText(ACTIVITY_KEY));

describe('activity', () => {
  beforeEach(() => window.localStorage.clear());

  it('counts games and wins by day, and keeps the newest first', () => {
    noteFinishedGame('nim', 'win', new Date(2026, 11, 24, 23));
    noteFinishedGame('nim', 'lose', new Date(2026, 11, 25, 1));
    noteFinishedGame('kings', 'win', new Date(2026, 11, 25, 2));

    const activity = readActivity();
    expect(activity.days).toEqual({
      '2026-12-24': { played: 1, won: 1 },
      '2026-12-25': { played: 2, won: 1 },
    });
    expect(activity.latest.map(({ slug }) => slug)).toEqual(['kings', 'nim', 'nim']);
    expect(sumOfDays(activity, ['2026-12-24', '2026-12-25', '2026-12-26'])).toEqual({
      played: 3,
      won: 2,
    });
  });

  it('counts wins in a row, which a draw ends too', () => {
    for (const outcome of ['win', 'win', 'draw', 'win'] as const) noteFinishedGame('nim', outcome);
    expect(winRowOf(readActivity(), 'nim')).toEqual({ best: 2, now: 1 });
    expect(winRowOf(readActivity(), 'kings')).toEqual({ best: 0, now: 0 });
  });

  it('takes only what makes sense from storage', () => {
    expect(parseActivity('nonsense')).toEqual({ days: {}, latest: [], winRows: {} });
    expect(
      parseActivity(
        JSON.stringify({
          days: { '2026-12-24': { played: 1, won: -1 }, soon: { played: 1, won: 1 } },
          latest: [{ dayKey: '2026-12-24', outcome: 'win', slug: 'chess' }, null],
          winRows: { chess: { best: 1, now: 1 }, nim: { best: 'x', now: 1 } },
        })
      )
    ).toEqual({ days: {}, latest: [], winRows: {} });
  });

  it('cuts the calendar into weeks that start on Monday', () => {
    // A Friday.
    const weeks = recentWeeks('2026-12-25', 2);
    expect(weeks[0]).toHaveLength(7);
    expect(weeks[0]?.[0]).toBe('2026-12-14');
    expect(weeks[1]).toEqual([
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
    ]);
  });
});
