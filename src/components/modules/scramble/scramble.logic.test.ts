import { describe, expect, it } from 'vitest';

import { scrambleWord } from './scramble.logic';

describe('scrambleWord', () => {
  it('keeps the same letters but never returns the word itself', () => {
    for (let attempt = 0; attempt < 50; attempt++) {
      const scrambled = scrambleWord('planet');

      expect([...scrambled].sort().join('')).toBe([...'planet'].sort().join(''));
      expect(scrambled).not.toBe('planet');
    }
  });

  it('returns a word of identical letters unchanged', () => {
    expect(scrambleWord('aaa')).toBe('aaa');
  });
});
