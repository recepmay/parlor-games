import { describe, expect, it } from 'vitest';

import {
  closestGames,
  findGames,
  foldText,
  matchesSearch,
  type SearchableGame,
} from './game-search';

const CHESS_LIKE: SearchableGame = {
  categoryLabel: 'Brain',
  modes: ['cpu', 'local', 'online'],
  tagline: 'Line up four discs before your rival.',
  title: 'Four in a Row',
};

const SOLO_WORDS: SearchableGame = {
  aka: 'Word Guess',
  categoryLabel: 'Words',
  modes: ['solo'],
  tagline: 'Guess the hidden word.',
  title: 'Five Letters',
};

describe('foldText', () => {
  it('ignores capitals and accents', () => {
    expect(foldText('Café ÉLAN')).toBe('cafe elan');
  });
});

describe('matchesSearch', () => {
  it('matches everything when nothing is typed', () => {
    expect(matchesSearch(CHESS_LIKE, '   ')).toBe(true);
  });

  it('finds a game by part of its name, in any case', () => {
    expect(matchesSearch(CHESS_LIKE, 'four in')).toBe(true);
    expect(matchesSearch(SOLO_WORDS, 'FIVE')).toBe(true);
  });

  it('finds a game by its other name', () => {
    expect(matchesSearch(SOLO_WORDS, 'word guess')).toBe(true);
  });

  it('finds a game by its type', () => {
    expect(matchesSearch(SOLO_WORDS, 'words')).toBe(true);
    expect(matchesSearch(CHESS_LIKE, 'brain')).toBe(true);
    expect(matchesSearch(CHESS_LIKE, 'words')).toBe(false);
  });

  it('finds multiplayer games by synonyms of how they are played', () => {
    expect(matchesSearch(CHESS_LIKE, 'multiplayer')).toBe(true);
    expect(matchesSearch(CHESS_LIKE, 'online')).toBe(true);
    expect(matchesSearch(SOLO_WORDS, 'multiplayer')).toBe(false);
    expect(matchesSearch(SOLO_WORDS, 'single player')).toBe(true);
  });

  it('needs every word to match', () => {
    expect(matchesSearch(CHESS_LIKE, 'brain multiplayer')).toBe(true);
    expect(matchesSearch(CHESS_LIKE, 'brain solo')).toBe(false);
  });
});

describe('findGames', () => {
  it('puts games first that have the words in their name', () => {
    const titles = findGames(
      [
        { ...CHESS_LIKE, tagline: 'Not a word search.', title: 'Letters' },
        { ...CHESS_LIKE, title: 'Crossword' },
        { ...CHESS_LIKE, title: 'Fill the Word' },
        { ...CHESS_LIKE, title: 'Word Chain' },
        { ...CHESS_LIKE, title: 'Checkers' },
      ],
      'Word'
    ).map(({ title }) => title);

    expect(titles).toEqual(['Word Chain', 'Fill the Word', 'Crossword', 'Letters']);
  });
});

describe('closestGames', () => {
  const games = [
    { title: 'Minesweeper' },
    { title: 'Sudoku' },
    { title: 'Tic-Tac-Toe' },
    { aka: 'Othello', title: 'Reversi' },
    { title: 'Find the Pairs' },
  ];

  const titlesFor = (text: string) => closestGames(games, text, 3).map(({ title }) => title);

  it.each([
    ['minesweper', 'Minesweeper'],
    ['sudoko', 'Sudoku'],
    ['tictactoe', 'Tic-Tac-Toe'],
    ['otello', 'Reversi'],
    ['find-pairs', 'Find the Pairs'],
    ['play-sudoku-online', 'Sudoku'],
  ])('takes %s for %s', (typed, title) => {
    expect(titlesFor(typed)[0]).toBe(title);
  });

  it('suggests nothing for something else, or for almost nothing', () => {
    expect(titlesFor('privacy-settings')).toEqual([]);
    expect(titlesFor('su')).toEqual([]);
    expect(titlesFor('')).toEqual([]);
  });
});
