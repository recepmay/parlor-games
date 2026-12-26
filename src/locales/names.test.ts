import { describe, expect, it } from 'vitest';

import { GAMES } from '@/libraries/constants/games';

import ui from './en/ui.json';

/**
 * Names of products that somebody owns. A game of Bentolino may work like one of them, because nobody
 * owns the rules of a game, but it must not carry the name. See `instructions/11-legal.md`.
 */
const OWNED_NAMES = [
  'Air Hockey',
  'Among Us',
  'Angry Birds',
  'Battleship',
  'Bejeweled',
  'Boggle',
  'Bop It',
  'Breakout',
  'Brick Breaker',
  'Bullseye',
  'Candy Crush',
  'Cluedo',
  'Codenames',
  'Color Switch',
  'Connect Four',
  'Connect 4',
  'Crossy Road',
  'Dobble',
  'Doodle Jump',
  'Flappy',
  'Frogger',
  'Fastest Finger',
  'GeoGuessr',
  'Guess Who',
  'Jenga',
  'Jeopardy',
  'Kahoot',
  'Lights Out',
  'Mastermind',
  'Memory',
  'Monopoly',
  'Othello',
  'Pac-Man',
  'Pacman',
  'Piano Tiles',
  'Pictionary',
  'Pong',
  'Quick Draw',
  'Quick Type',
  'QuickType',
  'Quick, Draw',
  'Qwirkle',
  'Rubik',
  'Rush Hour',
  'Scattergories',
  'Scrabble',
  'Simon',
  'Space Invaders',
  'Spot It',
  'Stratego',
  'Tetris',
  'Traffic Jam',
  'Trivial Pursuit',
  'TypeRacer',
  'UNO',
  'Word Hunt',
  'Wordle',
  'Yahtzee',
  '2048',
];

/** The part of the texts that asks about real things, by name. */
const QUIZZES = ['brandQuiz', 'emojiCinema'];

const isPartOfWord = (character: string | undefined) => /[\p{L}\d]/u.test(character ?? '');

/** The owned names in a text, as whole words. Capitals count, so "a clue" and "from memory" are fine. */
const ownedNamesIn = (text: string): string[] =>
  OWNED_NAMES.filter((name) => {
    const start = text.indexOf(name);

    return (
      start !== -1 && !isPartOfWord(text[start - 1]) && !isPartOfWord(text[start + name.length])
    );
  });

const slugAsTitle = (slug: string): string =>
  slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const textsIn = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];

  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(textsIn) : [];
};

describe('names that belong to somebody else', () => {
  it('are found, so this test can be trusted', () => {
    expect(ownedNamesIn('A game like Tetris.')).toEqual(['Tetris']);
    expect(ownedNamesIn('Say it from memory. Clues help.')).toEqual([]);
  });

  it('are not in the address of a game', () => {
    expect(GAMES.filter((game) => ownedNamesIn(slugAsTitle(game.slug)).length > 0)).toEqual([]);
  });

  it('are not in the texts of the site', () => {
    const { play, ...rest } = ui;
    const games = Object.entries(play).filter(([name]) => !QUIZZES.includes(name));

    expect(textsIn([rest, games]).filter((text) => ownedNamesIn(text).length > 0)).toEqual([]);
  });
});
