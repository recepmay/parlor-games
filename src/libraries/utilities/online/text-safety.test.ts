import { describe, expect, it } from 'vitest';

import { stripUnsafeCharacters } from './text-safety';

describe('stripUnsafeCharacters', () => {
  it('keeps ordinary text, accents and emoji', () => {
    expect(stripUnsafeCharacters('Zoë 👍 Çağla')).toBe('Zoë 👍 Çağla');
  });

  it('removes control and direction-changing characters', () => {
    expect(stripUnsafeCharacters('a\u0000b\u202Ec\u200Bd')).toBe('abcd');
  });

  it('squeezes runs of spaces', () => {
    expect(stripUnsafeCharacters('a    b')).toBe('a b');
  });
});
