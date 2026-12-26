import { describe, expect, it } from 'vitest';

import { isObject, isText } from './type-guards';

describe('type guards', () => {
  it('accepts only plain objects as objects', () => {
    expect(isObject({ code: 'ABCD' })).toBe(true);
    expect([null, undefined, [], 'text', 4].some(isObject)).toBe(false);
  });

  it('accepts only text as text', () => {
    expect(isText('')).toBe(true);
    expect([null, undefined, {}, 4].some(isText)).toBe(false);
  });
});
