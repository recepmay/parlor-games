import { describe, expect, it } from 'vitest';

import {
  parseIndexMove,
  parsePileMove,
  parsePointMove,
  parseSquareMove,
  playerOfSeat,
} from './online-moves';

describe('playerOfSeat', () => {
  it('makes the host the first player and everybody else the second', () => {
    expect(playerOfSeat('seat-1')).toBe(1);
    expect(playerOfSeat('seat-2')).toBe(2);
  });
});

describe('parseIndexMove', () => {
  it('accepts a place that exists', () => {
    expect(parseIndexMove({ index: 3 }, 8)).toEqual({ index: 3 });
  });

  it('refuses anything else', () => {
    for (const payload of [
      null,
      5,
      {},
      { index: -1 },
      { index: 8 },
      { index: 1.5 },
      { index: '2' },
    ]) {
      expect(parseIndexMove(payload, 8)).toBeNull();
    }
  });
});

describe('parseSquareMove', () => {
  it('accepts two squares that exist', () => {
    expect(parseSquareMove({ from: 1, to: 10 }, 64)).toEqual({ from: 1, to: 10 });
  });

  it('refuses a missing or out of range square', () => {
    expect(parseSquareMove({ from: 1 }, 64)).toBeNull();
    expect(parseSquareMove({ from: 1, to: 64 }, 64)).toBeNull();
    expect(parseSquareMove(undefined, 64)).toBeNull();
  });
});

describe('parsePointMove', () => {
  const limits = { firstColumn: 0, firstRow: -1, lastColumn: 8, lastRow: 11 };

  it('accepts a point on the pitch or in a goal', () => {
    expect(parsePointMove({ column: 4, row: -1 }, limits)).toEqual({ column: 4, row: -1 });
  });

  it('refuses a point outside the limits', () => {
    expect(parsePointMove({ column: 9, row: 3 }, limits)).toBeNull();
    expect(parsePointMove({ column: 1, row: 12 }, limits)).toBeNull();
    expect(parsePointMove({ column: 1 }, limits)).toBeNull();
  });
});

describe('parsePileMove', () => {
  it('accepts a pile and a count that could exist', () => {
    expect(parsePileMove({ count: 2, pileIndex: 1 }, 4, 9)).toEqual({ count: 2, pileIndex: 1 });
  });

  it('refuses a missing pile or an empty take', () => {
    expect(parsePileMove({ count: 0, pileIndex: 1 }, 4, 9)).toBeNull();
    expect(parsePileMove({ count: 2, pileIndex: 4 }, 4, 9)).toBeNull();
    expect(parsePileMove(null, 4, 9)).toBeNull();
  });
});
