import { describe, expect, it } from 'vitest';

import { GAMES, getGame } from '@/libraries/constants/games';

import { suggestGames } from './suggested-games';

const categoryOf = (slug: string) => getGame(slug)?.category;

describe('suggestGames', () => {
  it('has nothing to say without games to go by, or when everything was played', () => {
    expect(suggestGames([])).toEqual([]);
    expect(suggestGames(GAMES.map(({ slug }) => slug))).toEqual([]);
  });

  it('takes turns between the kinds of games somebody plays, and leaves out what they know', () => {
    const suggestions = suggestGames(['sudoku', 'hangman'], ['sudoku', 'hangman', 'paddle-duel']);
    expect(suggestions).toHaveLength(4);
    expect(suggestions.map(categoryOf)).toEqual(['brain', 'word', 'brain', 'word']);
    expect(suggestions).not.toContain('sudoku');
  });
});
