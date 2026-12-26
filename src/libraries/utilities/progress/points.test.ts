// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { GAMES } from '@/libraries/constants/games';
import { readStoredText } from '@/libraries/utilities/browser/stored-text';
import { LEVELS } from '@/types/game';

import {
  earnPoints,
  isPaidOut,
  PAID_RESULTS_PER_DAY,
  parseLedger,
  playerLevelOf,
  POINTS_KEY,
  pointsAtLevel,
  pointsByCategory,
  pointsFor,
  totalOf,
  winValue,
} from './points';

const TODAY = '2026-12-24';
const readLedger = () => parseLedger(readStoredText(POINTS_KEY));

describe('what a win is worth', () => {
  it('goes up with every level, in every game', () => {
    for (const { slug } of GAMES) {
      const values = LEVELS.map((level) => winValue({ level, slug }));
      expect(values).toEqual([...values].sort((first, second) => first - second));
      expect(new Set(values).size).toBe(LEVELS.length);
    }
  });

  it('is more for a longer game on the same level', () => {
    const [chance, quick, standard, long] = (
      ['high-card', 'tic-tac-toe', 'four-in-a-row', 'sudoku'] as const
    ).map((slug) => winValue({ level: 'hard', slug }));

    expect([chance, quick, standard, long]).toEqual([15, 30, 60, 90]);
  });

  it('counts a game without levels as medium, and people online as hard', () => {
    expect(winValue({ level: null, slug: 'kings' })).toBe(40);
    expect(winValue({ isOnline: true, level: 'easy', slug: 'four-in-a-row' })).toBe(60);
  });

  it('rewards a bigger grid and a daily game', () => {
    expect(winValue({ level: null, sizeStep: 2, slug: 'kings' })).toBe(60);
    expect(winValue({ isDaily: true, level: 'medium', slug: 'desert-dash' })).toBe(80);
  });

  it('gives half for a draw and nothing for a loss', () => {
    const terms = { level: 'medium', slug: 'four-in-a-row' } as const;

    expect(pointsFor('draw', terms)).toBe(20);
    expect(pointsFor('lose', terms)).toBe(0);
  });
});

describe('earning points', () => {
  beforeEach(() => window.localStorage.clear());

  it('adds up per game and per category', () => {
    earnPoints('win', { level: 'easy', slug: 'tic-tac-toe' }, TODAY);
    earnPoints('win', { level: 'hard', slug: 'tic-tac-toe' }, TODAY);
    earnPoints('win', { level: 'medium', slug: 'capitals' }, TODAY);

    const { byGame } = readLedger();
    expect(byGame).toEqual({ capitals: 20, 'tic-tac-toe': 40 });
    expect(pointsByCategory(byGame)).toMatchObject({ brain: 40, trivia: 0, world: 20 });
    expect(totalOf(byGame)).toBe(60);
  });

  it('stops after five results of a game a day, and starts again tomorrow', () => {
    const terms = { level: 'easy', slug: 'nim' } as const;
    for (let turn = 0; turn < PAID_RESULTS_PER_DAY; turn++) earnPoints('win', terms, TODAY);

    expect(isPaidOut(readLedger(), 'nim', TODAY)).toBe(true);
    expect(earnPoints('win', terms, TODAY).gained).toBe(0);
    expect(earnPoints('win', { ...terms, slug: 'mancala' }, TODAY).gained).toBeGreaterThan(0);
    expect(earnPoints('win', terms, '2026-12-25').gained).toBe(10);
  });

  it('does not use up a turn on a loss', () => {
    const terms = { level: 'easy', slug: 'nim' } as const;
    for (let turn = 0; turn < 9; turn++) earnPoints('lose', terms, TODAY);

    expect(earnPoints('win', terms, TODAY).gained).toBe(10);
  });

  it('tells when a new player level is reached', () => {
    const terms = { level: 'hard', slug: 'four-in-a-row' } as const;

    expect(earnPoints('win', terms, TODAY)).toEqual({ gained: 60, newLevel: null });
    expect(earnPoints('win', terms, TODAY)).toEqual({ gained: 60, newLevel: 2 });
  });
});

describe('player levels', () => {
  it('start at one and take a little more each time', () => {
    expect([1, 2, 3, 4].map(pointsAtLevel)).toEqual([0, 100, 250, 450]);
    expect(playerLevelOf(0)).toEqual({ level: 1, progress: 0, remaining: 100 });
    expect(playerLevelOf(99).level).toBe(1);
    expect(playerLevelOf(100).level).toBe(2);
    expect(playerLevelOf(175)).toEqual({ level: 2, progress: 0.5, remaining: 75 });
  });
});

describe('kept points', () => {
  it('ignores everything that cannot be right', () => {
    expect(parseLedger('nonsense').byGame).toEqual({});
    expect(parseLedger('[1]').byGame).toEqual({});
    expect(
      parseLedger('{"byGame":{"nim":10,"chess":5,"kings":-4,"sudoku":"many","mancala":1.5}}').byGame
    ).toEqual({ nim: 10 });
  });
});
