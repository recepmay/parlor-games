// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import {
  MAX_RECENT_GAMES,
  parseRecentGames,
  readRecentSnapshot,
  rememberRecentGame,
} from './recent-games';

beforeEach(() => window.localStorage.clear());

const recentSlugs = () => parseRecentGames(readRecentSnapshot()).map((game) => game.slug);

describe('recent games', () => {
  it('is empty at first', () => {
    expect(recentSlugs()).toEqual([]);
  });

  it('lists the newest game first and each game once', () => {
    ['sudoku', 'reversi', 'sudoku'].forEach(rememberRecentGame);

    expect(recentSlugs()).toEqual(['sudoku', 'reversi']);
  });

  it('keeps a short list', () => {
    ['sudoku', 'reversi', 'nim', 'paddle-duel', 'mancala', 'hangman'].forEach(rememberRecentGame);

    expect(recentSlugs()).toHaveLength(MAX_RECENT_GAMES);
    expect(recentSlugs()).not.toContain('sudoku');
  });

  it('ignores damaged storage and games that no longer exist', () => {
    expect(parseRecentGames('not json')).toEqual([]);
    expect(parseRecentGames('{"slug":"nim"}')).toEqual([]);
    expect(parseRecentGames('["gone-game", 4, "nim"]').map((game) => game.slug)).toEqual(['nim']);
  });
});
