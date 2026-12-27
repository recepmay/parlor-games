// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import type { GameResult } from '@/types/game';

import { bestTimesOf, judgeTime, keepBestTime, readBestTime } from './best-times';

const KINGS = { level: 'easy', slug: 'kings' } as const;

const solvedIn = (seconds: number, more: Partial<GameResult> = {}): GameResult => ({
  gridSize: 6,
  outcome: 'win',
  seconds,
  ...more,
});

beforeEach(() => localStorage.clear());

describe('the best time', () => {
  it('is kept the first time, without a fuss', () => {
    expect(judgeTime(solvedIn(80), KINGS)).toEqual({ earlier: null, isBeaten: false });
    expect(readBestTime('kings-easy-6')).toBe(80);
  });

  it('is only replaced by a better one', () => {
    judgeTime(solvedIn(80), KINGS);
    expect(judgeTime(solvedIn(95), KINGS)).toEqual({ earlier: 80, isBeaten: false });
    expect(judgeTime(solvedIn(80), KINGS)).toEqual({ earlier: 80, isBeaten: false });
    expect(judgeTime(solvedIn(61), KINGS)).toEqual({ earlier: 80, isBeaten: true });
    expect(readBestTime('kings-easy-6')).toBe(61);
  });

  it('needs a win without help, and a clock', () => {
    expect(judgeTime(solvedIn(9, { isAssisted: true }), KINGS)).toBeNull();
    expect(judgeTime(solvedIn(9, { outcome: 'lose' }), KINGS)).toBeNull();
    expect(judgeTime(solvedIn(0), KINGS)).toBeNull();
    expect(judgeTime({ outcome: 'win' }, KINGS)).toBeNull();
    expect(readBestTime('kings-easy-6')).toBeNull();
  });

  it('is apart for every level and grid', () => {
    judgeTime(solvedIn(80), KINGS);
    judgeTime(solvedIn(200, { gridSize: 9 }), KINGS);
    judgeTime(solvedIn(300), { ...KINGS, level: 'hard' });
    expect(bestTimesOf(KINGS)).toEqual([
      { gridSize: 6, seconds: 80 },
      { gridSize: 9, seconds: 200 },
    ]);
  });

  it('can be of a game without grids or levels', () => {
    judgeTime(solvedIn(140, { gridSize: undefined }), { slug: 'fifteen-puzzle' });
    expect(bestTimesOf({ slug: 'fifteen-puzzle' })).toEqual([
      { gridSize: undefined, seconds: 140 },
    ]);
  });

  it('is left to the games that show their own', () => {
    keepBestTime('vanishing-maze-easy', 41_200);
    expect(bestTimesOf({ level: 'easy', slug: 'vanishing-maze' })).toEqual([]);
  });

  it.each(['', 'soon', '-4', 'Infinity'])('is not %s', (text) => {
    localStorage.setItem('bentolino:best-time:nonogram-easy', text);
    expect(readBestTime('nonogram-easy')).toBeNull();
    keepBestTime('nonogram-easy', 12);
    expect(readBestTime('nonogram-easy')).toBe(12);
  });
});
