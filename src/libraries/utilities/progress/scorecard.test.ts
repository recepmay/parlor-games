import { describe, expect, it } from 'vitest';

import {
  createPlayerId,
  type Friend,
  parseFriends,
  rankPlayers,
  readScorecard,
  type Scorecard,
  scorecardHref,
  withFriend,
} from './scorecard';

const NO_POINTS = { bluff: 0, brain: 0, quick: 0, trivia: 0, word: 0, world: 0 };

const CARD: Scorecard = {
  id: 'abcdefgh12345678',
  name: 'Ada & Bo',
  points: { ...NO_POINTS, brain: 40, word: 120 },
};

const searchOf = (href: string) => href.slice(href.indexOf('?'));

const friend = (changes: Partial<Friend>): Friend => ({
  ...CARD,
  dayKey: '2026-12-24',
  ...changes,
});

describe('a scorecard in a link', () => {
  it('comes out as it went in', () => {
    expect(readScorecard(searchOf(scorecardHref(CARD)))).toEqual(CARD);
    expect(readScorecard(searchOf(scorecardHref({ ...CARD, name: '' })))?.name).toBe('');
  });

  it('accepts the number every device makes for itself', () => {
    const id = createPlayerId();
    expect(readScorecard(searchOf(scorecardHref({ ...CARD, id })))?.id).toBe(id);
  });

  it.each([
    '',
    '?from=abcdefgh12345678',
    '?from=abcdefgh12345678&points=1.2.3',
    '?from=abcdefgh12345678&points=1.2.3.4.5.-6',
    '?from=abcdefgh12345678&points=1.2.3.4.5.99999999',
    '?from=<script>&points=1.2.3.4.5.6',
  ])('refuses %s', (search) => {
    expect(readScorecard(search)).toBeNull();
  });

  it('shortens a long name and takes out hidden characters', () => {
    const name = `A\u202Eda${'x'.repeat(40)}`;
    const card = readScorecard(searchOf(scorecardHref({ ...CARD, name })));

    expect(card?.name).toHaveLength(20);
    expect(card?.name.startsWith('Adax')).toBe(true);
  });
});

describe('friends', () => {
  it('replaces an older card of the same person', () => {
    const newer = friend({ points: { ...NO_POINTS, word: 200 } });

    expect(withFriend([friend({ id: 'zzzzzzzz' }), friend({})], newer)).toEqual([
      newer,
      friend({ id: 'zzzzzzzz' }),
    ]);
  });

  it('keeps only what can be right', () => {
    expect(parseFriends('')).toEqual([]);
    expect(parseFriends(JSON.stringify([friend({}), { id: 'x' }, 4, { ...CARD }]))).toEqual([
      friend({}),
    ]);
  });
});

describe('the ranking', () => {
  const own = { ...NO_POINTS, brain: 100, word: 60 };
  const friends = [friend({}), friend({ id: 'zzzzzzzz', points: { ...NO_POINTS, brain: 300 } })];

  it('ranks by all points, with a shared place for equal ones', () => {
    expect(
      rankPlayers(own, friends, 'all').map(({ friend: person, points, rank }) => [
        person?.id ?? 'you',
        points,
        rank,
      ])
    ).toEqual([
      ['zzzzzzzz', 300, 1],
      ['you', 160, 2],
      ['abcdefgh12345678', 160, 2],
    ]);
  });

  it('ranks each category by itself', () => {
    expect(rankPlayers(own, friends, 'word')[0]?.friend?.id).toBe('abcdefgh12345678');
    expect(rankPlayers(own, friends, 'brain').map(({ rank }) => rank)).toEqual([1, 2, 3]);
  });
});
