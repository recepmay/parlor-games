// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { drawFresh, type FreshMemory, orderFresh, rememberDealt } from './fresh-picks';

const memory: FreshMemory<string> = { keyOf: (item) => item, scope: 'test' };
const pool = Array.from({ length: 10 }, (_, index) => `item-${index}`);

beforeEach(() => window.localStorage.clear());

describe('fresh picks', () => {
  it('deals every item once before any item comes back', () => {
    const dealt = [...drawFresh(memory, pool, 4), ...drawFresh(memory, pool, 4)];

    expect(new Set(dealt).size).toBe(8);
    const last = drawFresh(memory, pool, 2);
    expect(new Set([...dealt, ...last]).size).toBe(10);
  });

  it('starts over with the item dealt longest ago, once all have been seen', () => {
    pool.forEach((item) => rememberDealt(memory, [item]));

    expect(orderFresh(memory, pool)[0]).toBe('item-0');
    expect(orderFresh(memory, pool).at(-1)).toBe('item-9');
  });

  it('puts what was dealt again at the end of the line', () => {
    pool.forEach((item) => rememberDealt(memory, [item]));
    rememberDealt(memory, ['item-0']);

    expect(orderFresh(memory, pool)[0]).toBe('item-1');
    expect(orderFresh(memory, pool).at(-1)).toBe('item-0');
  });

  it('keeps each scope apart', () => {
    rememberDealt(memory, pool);

    expect(orderFresh({ ...memory, scope: 'other' }, pool)).toHaveLength(10);
    expect(new Set(orderFresh({ ...memory, scope: 'other' }, pool))).toEqual(new Set(pool));
  });

  it('copes with broken stored data', () => {
    window.localStorage.setItem('bentolino-fresh:test', '{not json');

    expect(drawFresh(memory, pool, 3)).toHaveLength(3);
  });

  it('works without storage, as in a server render', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage') as PropertyDescriptor;
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: () => {
        throw new Error('blocked');
      },
    });

    expect(drawFresh(memory, pool, 3)).toHaveLength(3);
    Object.defineProperty(window, 'localStorage', original);
  });
});
