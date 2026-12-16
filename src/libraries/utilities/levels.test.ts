import { describe, expect, it } from 'vitest';

import { type Leveled, sampleForLevel, wordsForLevel } from './levels';

const item = (id: number, level: Leveled['level']) => ({ id, level });

describe('sampleForLevel', () => {
  const items = [
    ...[1, 2, 3, 4, 5].map((index) => item(index, 'easy')),
    ...[6, 7, 8].map((index) => item(index, 'medium')),
    item(9, 'hard'),
  ];

  it('draws only from the requested level when it has enough', () => {
    for (let index = 0; index < 20; index++)
      expect(sampleForLevel(items, 4, 'easy').every((item) => item.level === 'easy')).toBe(true);
  });

  it('never repeats an item', () => {
    for (let index = 0; index < 20; index++) {
      const ids = sampleForLevel(items, 8, 'hard').map((item) => item.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('tops up from neighbouring levels when the level is short, nearest first', () => {
    const picked = sampleForLevel(items, 3, 'hard');
    expect(picked).toHaveLength(3);
    expect(picked.filter((item) => item.level === 'hard')).toHaveLength(1);
    expect(picked.filter((item) => item.level === 'medium')).toHaveLength(2);
  });

  it('ignores items without a level unless nothing else is left', () => {
    expect(
      sampleForLevel<{ id: number; level?: string }>([{ id: 1 }, item(2, 'easy')], 1, 'easy').map(
        (item) => item.id
      )
    ).toEqual([2]);
  });
});

describe('wordsForLevel', () => {
  const words = ['cat', 'apple', 'garden', 'kitchen', 'elephant', 'chocolate'];

  it('splits words into length bands', () => {
    expect(wordsForLevel(words, 'easy', 5, 7)).toEqual(['cat', 'apple']);
    expect(wordsForLevel(words, 'medium', 5, 7)).toEqual(['garden', 'kitchen']);
    expect(wordsForLevel(words, 'hard', 5, 7)).toEqual(['elephant', 'chocolate']);
  });

  it('falls back to every word when a band is empty', () => {
    expect(wordsForLevel(['cat', 'dog'], 'hard', 5, 7)).toEqual(['cat', 'dog']);
  });
});
