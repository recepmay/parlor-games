import { describe, expect, it } from 'vitest';

import { LEVELS } from '@/types/game';

import { getGame } from './games';
import { hasFiveLevels, LEVEL_GAME_SLUGS, toDifficulty } from './level-games';

describe('games with five levels', () => {
  it('only lists games that exist and have a difficulty', () => {
    for (const slug of LEVEL_GAME_SLUGS) {
      expect(getGame(slug)?.hasDifficulty, slug).toBe(true);
    }
  });

  it('lists every game once', () => {
    expect(new Set(LEVEL_GAME_SLUGS).size).toBe(LEVEL_GAME_SLUGS.length);
  });

  it('tells the five-level games from the others', () => {
    expect(hasFiveLevels('trivia-quiz')).toBe(true);
    expect(hasFiveLevels('tic-tac-toe')).toBe(false);
  });

  it('runs the levels from very easy to very hard', () => {
    expect(LEVELS).toEqual(['veryEasy', 'easy', 'medium', 'hard', 'veryHard']);
  });

  it('folds the outer levels into the nearest of the three for the other games', () => {
    expect(toDifficulty('veryEasy')).toBe('easy');
    expect(toDifficulty('veryHard')).toBe('hard');
    expect(toDifficulty('medium')).toBe('medium');
  });
});
