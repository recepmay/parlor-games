import { describe, expect, it } from 'vitest';

import { matchesSearch, normalizeText, type SearchableGame } from './game-search';

const CHESS_LIKE: SearchableGame = {
  categoryLabel: 'Brain',
  modes: ['cpu', 'local', 'online'],
  tagline: 'Line up four discs before your rival.',
  title: 'Four in a Row',
};

const SOLO_WORDS: SearchableGame = {
  aka: 'Wordle',
  categoryLabel: 'Words',
  modes: ['solo'],
  tagline: 'Guess the hidden word.',
  title: 'Five Letters',
};

describe('normalizeText', () => {
  it('ignores capitals and accents', () => {
    expect(normalizeText('Café ÉLAN')).toBe('cafe elan');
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
    expect(matchesSearch(SOLO_WORDS, 'wordle')).toBe(true);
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
