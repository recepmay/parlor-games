import { describe, expect, it } from 'vitest';

import { type Entries, isSyncedKey, mergeEntries } from './merge-play-data';

const RECORD = 'bentolino:record:nim';
const record = (win: number, lose = 0, draw = 0) => JSON.stringify({ draw, lose, win });

const mergeText = (key: string, base: null | string, mine: unknown, theirs: unknown): unknown =>
  JSON.parse(
    mergeEntries(
      base === null ? null : { [key]: base },
      { [key]: JSON.stringify(mine) },
      { [key]: JSON.stringify(theirs) }
    )[key] ?? 'null'
  );

describe('mergeEntries', () => {
  it('takes the side that changed', () => {
    const base = { [RECORD]: record(1) };
    expect(mergeEntries(base, { [RECORD]: record(2) }, base)).toEqual({ [RECORD]: record(2) });
    expect(mergeEntries(base, base, { [RECORD]: record(3) })).toEqual({ [RECORD]: record(3) });
  });

  it('adds up what was won on two devices since they last agreed', () => {
    expect(
      mergeText(RECORD, record(10, 1), { draw: 0, lose: 1, win: 12 }, { draw: 1, lose: 1, win: 13 })
    ).toEqual({ draw: 1, lose: 1, win: 15 });
  });

  it('counts nothing twice when a device meets the account for the first time', () => {
    expect(
      mergeText(RECORD, null, { draw: 0, lose: 2, win: 5 }, { draw: 1, lose: 0, win: 5 })
    ).toEqual({
      draw: 1,
      lose: 2,
      win: 5,
    });
  });

  it('adds up a game that both began after they last agreed', () => {
    const merged = mergeEntries({}, { [RECORD]: record(2) }, { [RECORD]: record(3) });
    expect(JSON.parse(merged[RECORD] ?? '')).toEqual({ draw: 0, lose: 0, win: 5 });
  });

  it('deletes what one side deleted, unless the other side went on with it', () => {
    const base = { [RECORD]: record(1) };
    expect(mergeEntries(base, {}, base)).toEqual({});
    expect(mergeEntries(base, base, {})).toEqual({});
    expect(mergeEntries(base, {}, { [RECORD]: record(2) })).toEqual({ [RECORD]: record(2) });
  });

  it('never lowers a best score, a best time or a star', () => {
    const merge = (key: string, base: string, mine: string, theirs: string) =>
      mergeEntries({ [key]: base }, { [key]: mine }, { [key]: theirs })[key];

    // A game that was open during the last merge can still write a score below the new best.
    expect(merge('bentolino:best:snake', '50', '20', '50')).toBe('50');
    expect(merge('bentolino:best-time:sudoku', '90', '120', '90')).toBe('90');
    expect(merge('bentolino:best-time:sudoku', '90', '80', '70')).toBe('70');
    expect(
      JSON.parse(merge('bentolino:stars', '{}', '{"nim":1,"kings":3}', '{"nim":2}') ?? '')
    ).toEqual({
      kings: 3,
      nim: 2,
    });
  });

  it('adds up points by game, and the paid results of one day', () => {
    const ledger = (nim: number, paid: number, dayKey = '2026-12-26') => ({
      byGame: { nim },
      dayKey,
      paidToday: { nim: paid },
    });

    const base = JSON.stringify(ledger(100, 1));
    expect(mergeText('bentolino:points', base, ledger(120, 2), ledger(140, 3))).toEqual(
      ledger(160, 4)
    );

    expect(
      mergeText('bentolino:points', base, ledger(120, 2), ledger(140, 1, '2026-12-27'))
    ).toEqual(ledger(160, 1, '2026-12-27'));
  });

  it('joins two calendars of activity', () => {
    const DAY = '2026-12-26';
    const nim = { dayKey: DAY, outcome: 'win', slug: 'nim' };
    const kings = { dayKey: DAY, outcome: 'lose', slug: 'kings' };
    const snake = { dayKey: '2026-12-25', outcome: 'win', slug: 'snake-run' };

    const base = {
      days: { '2026-12-25': { played: 1, won: 1 } },
      latest: [snake],
      winRows: { nim: { best: 4, now: 0 } },
    };

    expect(
      mergeText(
        'bentolino:activity',
        JSON.stringify(base),
        {
          ...base,
          days: { ...base.days, [DAY]: { played: 1, won: 1 } },
          latest: [nim, snake],
          winRows: { nim: { best: 4, now: 1 } },
        },
        { ...base, days: { ...base.days, [DAY]: { played: 1, won: 0 } }, latest: [kings, snake] }
      )
    ).toEqual({
      days: { '2026-12-25': { played: 1, won: 1 }, [DAY]: { played: 2, won: 1 } },
      latest: [nim, kings, snake],
      winRows: { nim: { best: 4, now: 1 } },
    });
  });

  it('keeps the first word and puzzle of a day, and the best score', () => {
    const DAY = '2026-12-26';

    expect(
      mergeText(
        'bentolino:daily-archive',
        '{}',
        { [DAY]: { score: { label: '30', outcome: 'win' }, word: { label: '3', outcome: 'win' } } },
        { [DAY]: { score: { label: '20', outcome: 'win' }, word: { label: '5', outcome: 'win' } } }
      )
    ).toEqual({
      [DAY]: { score: { label: '30', outcome: 'win' }, word: { label: '5', outcome: 'win' } },
    });

    expect(mergeText('bentolino:daily', '{}', { [DAY]: 7 }, { [DAY]: 9 })).toEqual({ [DAY]: 9 });
  });

  it('adds and removes favourites and friends of both devices', () => {
    expect(
      mergeText(
        'bentolino:favourites',
        '["nim","kings"]',
        ['kings', 'sudoku'],
        ['nim', 'kings', 'jigsaw']
      )
    ).toEqual(['kings', 'jigsaw', 'sudoku']);

    const friend = (id: string, dayKey: string) => ({ dayKey, id, name: id });

    expect(
      mergeText(
        'bentolino:friends',
        JSON.stringify([friend('aaaaaaaa', '2026-12-01'), friend('bbbbbbbb', '2026-12-01')]),
        [friend('aaaaaaaa', '2026-12-20')],
        [
          friend('aaaaaaaa', '2026-12-10'),
          friend('bbbbbbbb', '2026-12-01'),
          friend('cccccccc', '2026-12-05'),
        ]
      )
    ).toEqual([friend('aaaaaaaa', '2026-12-20'), friend('cccccccc', '2026-12-05')]);
  });

  it('gives a player one id everywhere', () => {
    const key = 'bentolino:player-id';
    expect(mergeEntries(null, { [key]: 'here' }, { [key]: 'account' })).toEqual({
      [key]: 'account',
    });
  });

  it('survives texts that cannot be read', () => {
    const merged = mergeEntries(null, { [RECORD]: '{broken' }, { [RECORD]: record(3) });
    expect(JSON.parse(merged[RECORD] ?? '')).toEqual({ draw: 0, lose: 0, win: 3 });
  });

  it('gives both devices the same result, whoever is first', () => {
    const base: Entries = { 'bentolino:favourites': '["nim"]', [RECORD]: record(5) };
    const phone: Entries = { 'bentolino:favourites': '["nim","kings"]', [RECORD]: record(7) };
    const laptop: Entries = { 'bentolino:favourites': '[]', [RECORD]: record(6) };
    const inAccount = mergeEntries(base, phone, base);
    const onLaptop = mergeEntries(base, laptop, inAccount);
    expect(mergeEntries(inAccount, inAccount, onLaptop)).toEqual(onLaptop);
    expect(JSON.parse(onLaptop[RECORD] ?? '')).toEqual({ draw: 0, lose: 0, win: 8 });
    expect(onLaptop['bentolino:favourites']).toBe('["kings"]');
  });
});

describe('isSyncedKey', () => {
  it('knows what belongs to a person and what to a device', () => {
    expect(
      ['bentolino:record:nim', 'bentolino:points', 'bentolino:best-time:sudoku'].every(isSyncedKey)
    ).toBe(true);

    expect(
      [
        'bentolino:theme',
        'bentolino:sound',
        'bentolino:saved:kings',
        'bentolino:room',
        'other',
      ].some(isSyncedKey)
    ).toBe(false);
  });
});
