import { describe, expect, it } from 'vitest';

import type { Standing } from '@/types/players';

import { createRoster } from '@/libraries/utilities/game/roster';

import {
  eveningOf,
  matchCountOf,
  parseTableScore,
  tableScoreOf,
  winnerOf,
  withWinner,
} from './table-score';

const NOW = new Date(2026, 11, 26, 21);
const NAMES = ['Ada', 'Bo'];

const roster = createRoster({
  humanCount: 2,
  mode: 'local',
  nameFor: (position) => `Player ${position + 1}`,
  names: NAMES,
});

const standing = (seatId: string, rank: number): Standing => ({
  display: '1',
  name: seatId,
  rank,
  score: 1,
  seatId,
  tone: 'you',
});

describe('the score of an evening', () => {
  it('goes on over several games', () => {
    const first = withWinner(tableScoreOf('', NAMES, NOW), 0);
    const second = withWinner(tableScoreOf(JSON.stringify(first), NAMES, NOW), 1);
    const third = withWinner(tableScoreOf(JSON.stringify(second), NAMES, NOW), null);
    expect(third).toMatchObject({ draws: 1, wins: [1, 1] });
    expect(matchCountOf(third)).toBe(3);
  });

  it('starts again for other people and on another day, but not at midnight', () => {
    const kept = JSON.stringify(withWinner(tableScoreOf('', NAMES, NOW), 0));
    expect(tableScoreOf(kept, NAMES, new Date(2026, 11, 27, 1)).wins).toEqual([1, 0]);
    expect(tableScoreOf(kept, NAMES, new Date(2026, 11, 27, 9)).wins).toEqual([0, 0]);
    expect(tableScoreOf(kept, ['Ada', 'Cas'], NOW).wins).toEqual([0, 0]);
    expect(tableScoreOf(kept, [...NAMES, 'Cas'], NOW).wins).toEqual([0, 0, 0]);
    expect(eveningOf(new Date(2026, 11, 27, 4, 59))).toBe(eveningOf(NOW));
  });

  it.each([
    '',
    'null',
    '{}',
    '{"day":"x","draws":-1,"names":[],"wins":[]}',
    '{"day":"x","draws":0,"names":["A"],"wins":[]}',
    '{"day":"x","draws":0,"names":["A"],"wins":["1"]}',
  ])('takes nothing from %s', (text) => {
    expect(parseTableScore(text)).toBeNull();
  });
});

describe('who won', () => {
  it('is the side of the outcome in a match between two', () => {
    expect(winnerOf({ outcome: 'win' }, roster)).toBe(0);
    expect(winnerOf({ outcome: 'lose' }, roster)).toBe(1);
    expect(winnerOf({ outcome: 'draw' }, roster)).toBeNull();
  });

  it('is on top of the ranking when there is one', () => {
    const [one, two] = roster.map(({ id }) => id) as [string, string];
    expect(
      winnerOf({ outcome: 'win', standings: [standing(two, 1), standing(one, 2)] }, roster)
    ).toBe(1);
    expect(
      winnerOf({ outcome: 'win', standings: [standing(two, 1), standing(one, 1)] }, roster)
    ).toBeNull();
    expect(winnerOf({ outcome: 'win', standings: [standing('else', 1)] }, roster)).toBeUndefined();
  });

  it('is said by a game that more people can play', () => {
    expect(winnerOf({ outcome: 'win', winnerPosition: 1 }, roster)).toBe(1);
    expect(winnerOf({ outcome: 'draw', winnerPosition: null }, roster)).toBeNull();
    expect(winnerOf({ outcome: 'win', winnerPosition: 2 }, roster)).toBeUndefined();
  });

  it('is not known for more people without a ranking', () => {
    expect(winnerOf({ outcome: 'win' }, [...roster, ...roster])).toBeUndefined();
  });
});
