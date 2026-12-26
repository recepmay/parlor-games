// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { getGame } from '@/libraries/constants/games';

import {
  awardStars,
  canHaveStars,
  countStars,
  levelForNextStar,
  parseStars,
  starsForWin,
} from './stars';

describe('stars', () => {
  beforeEach(() => window.localStorage.clear());

  it('gives one, two and three stars for a win on easy, medium and hard', () => {
    const forLevel = (level: 'easy' | 'hard' | 'medium' | 'veryEasy' | 'veryHard') =>
      starsForWin({ hasDifficulty: true, level, wins: 1 });

    expect(forLevel('veryEasy')).toBe(1);
    expect(forLevel('easy')).toBe(1);
    expect(forLevel('medium')).toBe(2);
    expect(forLevel('hard')).toBe(3);
    expect(forLevel('veryHard')).toBe(3);
  });

  it('counts wins in a game without levels', () => {
    const forWins = (wins: number) => starsForWin({ hasDifficulty: false, level: 'medium', wins });

    expect([1, 2, 3, 4, 5, 9].map(forWins)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it('never takes a star away', () => {
    expect(awardStars('sudoku', 3)).toEqual({ earlier: 0, now: 3 });
    expect(awardStars('sudoku', 1)).toEqual({ earlier: 3, now: 3 });
  });

  it('knows which level brings the next star', () => {
    expect(levelForNextStar(0)).toBeNull();
    expect(levelForNextStar(1)).toBe('medium');
    expect(levelForNextStar(2)).toBe('hard');
    expect(levelForNextStar(3)).toBeNull();
  });

  it('leaves out games that are only played by several people', () => {
    expect(canHaveStars(getGame('sudoku')!)).toBe(true);
    expect(canHaveStars(getGame('table-hockey')!)).toBe(false);
  });

  it('survives anything in storage', () => {
    expect(parseStars('{"sudoku":2,"kings":9,"arrows":"3","nim":-1}')).toEqual({ sudoku: 2 });
    for (const text of ['', '{', '[1]', 'null']) expect(parseStars(text)).toEqual({});
  });
});

describe('wins from before there were stars', () => {
  beforeEach(() => window.localStorage.clear());

  it('are worth one star', () => {
    expect(countStars(undefined, 4)).toBe(1);
    expect(countStars(undefined, 0)).toBe(0);
    expect(countStars(3, 1)).toBe(3);
  });

  it('are not celebrated again as a new star', () => {
    expect(awardStars('nim', 1, 4)).toEqual({ earlier: 1, now: 1 });
    expect(awardStars('nim', 2, 5)).toEqual({ earlier: 1, now: 2 });
  });
});
