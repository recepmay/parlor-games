import { describe, expect, it } from 'vitest';

import { hasSameShape } from './same-shape';

describe('hasSameShape', () => {
  const sample = { board: [0, 0], lastMove: null, pieces: [null, { owner: 1 }], turn: 1 };

  it('looks only at the values of something that is numbered', () => {
    expect(hasSameShape({ 1: 4, 9: 2 }, { 3: 6 })).toBe(true);
    expect(hasSameShape({ 1: 4 }, { 3: 'x' })).toBe(false);
  });

  it('never takes a map, which is empty after it was written down', () => {
    expect(hasSameShape({ clues: new Map([[1, 2]]) }, { clues: {} })).toBe(false);
  });

  it('accepts a later position of the same game', () => {
    expect(
      hasSameShape(sample, {
        board: [1, 2],
        lastMove: { from: 1 },
        pieces: [{ owner: 2 }, null],
        turn: 2,
      })
    ).toBe(true);
  });

  it.each([
    ['nothing', null],
    ['a text', 'board'],
    ['a missing part', { board: [0], lastMove: null, turn: 1 }],
    ['another kind of value', { ...sample, turn: '1' }],
    ['null where there always is a value', { ...sample, turn: null }],
    ['a list with other things in it', { ...sample, board: ['x'] }],
    ['an object where a list belongs', { ...sample, board: {} }],
    ['a piece without an owner', { ...sample, pieces: [{}] }],
  ])('refuses %s', (_, value) => {
    expect(hasSameShape(sample, value)).toBe(false);
  });
});
