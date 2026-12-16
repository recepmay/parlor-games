import { describe, expect, it } from 'vitest';

import content from '@/locales/en/content/line-up.json';

import {
  buildChallenges,
  type Challenge,
  correctOrder,
  cpuOrder,
  ITEMS_PER_ROUND,
  judge,
  moveItem,
  ROUND_COUNT,
  scoreOrder,
} from './line-up.logic';

const challenge: Challenge = {
  direction: 'desc',
  items: [
    { id: 'a', label: 'A', value: 10 },
    { id: 'b', label: 'B', value: 30 },
    { id: 'c', label: 'C', value: 20 },
  ],
  kind: 'set',
};

describe('line up rules', () => {
  it('orders by value in the asked direction', () => {
    expect(correctOrder(challenge)).toEqual(['b', 'c', 'a']);
    expect(correctOrder({ ...challenge, direction: 'asc' })).toEqual(['a', 'c', 'b']);
  });

  it('scores items sitting in the exact right place', () => {
    expect(scoreOrder(['b', 'c', 'a'], ['b', 'c', 'a'])).toBe(3);
    expect(scoreOrder(['b', 'a', 'c'], ['b', 'c', 'a'])).toBe(1);
    expect(scoreOrder(['a', 'b', 'c'], ['b', 'c', 'a'])).toBe(0);
  });

  it('moves items and ignores out-of-range moves', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 1, 0)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, 3)).toEqual(['a', 'b', 'c']);
  });

  it('builds four rounds of five items with unambiguous order', () => {
    for (let index = 0; index < 30; index++) {
      const challenges = buildChallenges(content.sets);
      expect(challenges).toHaveLength(ROUND_COUNT);
      challenges.forEach((otherChallenge) => {
        expect(otherChallenge.items).toHaveLength(ITEMS_PER_ROUND);
        expect(new Set(otherChallenge.items.map((item) => item.id)).size).toBe(ITEMS_PER_ROUND);
        expect(new Set(otherChallenge.items.map((item) => item.value)).size).toBe(ITEMS_PER_ROUND);
      });
      expect(
        challenges.filter((otherChallenge) => otherChallenge.kind === 'westEast')
      ).toHaveLength(1);
      expect(challenges.filter((otherChallenge) => otherChallenge.kind === 'area')).toHaveLength(1);
    }
  });

  it('west to east puts the smaller longitude first, and countries are at least 8° apart', () => {
    const west = buildChallenges(content.sets).find(
      (otherChallenge) => otherChallenge.kind === 'westEast'
    ) as Challenge;
    const values = correctOrder(west).map(
      (id) => (west.items.find((item) => item.id === id) as { value: number }).value
    );
    expect([...values].sort((firstValue, secondValue) => firstValue - secondValue)).toEqual(values);
    values
      .slice(1)
      .forEach((value, index) =>
        expect(value - (values[index] as number)).toBeGreaterThanOrEqual(8)
      );
  });

  it('keeps the CPU a few swaps from perfect, never losing or duplicating items', () => {
    const correct = ['a', 'b', 'c', 'd', 'e'];
    for (let index = 0; index < 200; index++) {
      const order = cpuOrder(correct, 'easy');
      expect([...order].sort()).toEqual(correct);
    }
    for (let index = 0; index < 100; index++)
      expect(scoreOrder(cpuOrder(correct, 'hard'), correct)).toBeGreaterThanOrEqual(3);
  });

  it('judges by total correct positions', () => {
    expect(judge(12, 9)).toBe('win');
    expect(judge(5, 9)).toBe('lose');
    expect(judge(9, 9)).toBe('draw');
  });
});
