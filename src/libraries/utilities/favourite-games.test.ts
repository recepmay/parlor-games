// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { parseFavourites, readFavouritesSnapshot, toggleFavourite } from './favourite-games';

const favourites = () => parseFavourites(readFavouritesSnapshot()).map((game) => game.slug);

beforeEach(() => localStorage.clear());

describe('favourite games', () => {
  it('are added at the end and taken out again', () => {
    toggleFavourite('sudoku');
    toggleFavourite('nim');
    expect(favourites()).toEqual(['sudoku', 'nim']);

    toggleFavourite('sudoku');
    expect(favourites()).toEqual(['nim']);
  });

  it('leave out what is not a game', () => {
    expect(parseFavourites('["nim","solitaire",4]').map((game) => game.slug)).toEqual(['nim']);
    expect(parseFavourites('{')).toEqual([]);
  });
});
