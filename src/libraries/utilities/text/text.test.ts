import { describe, expect, it } from 'vitest';

import { levenshtein, matchesAnswer, normalizeText } from './text';

describe('text helpers', () => {
  it('normalizes accents, case and punctuation', () => {
    expect(normalizeText('  Café-Au Lait! ')).toBe('cafeaulait');
    expect(normalizeText('Tom & Jerry')).toBe('tomandjerry');
  });

  it('computes edit distance', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3);
    expect(levenshtein('', 'abc')).toBe(3);
  });

  it('forgives one typo in medium words but not in short ones', () => {
    expect(matchesAnswer('titanik', ['Titanic'])).toBe(true);
    expect(matchesAnswer('jaws', ['Jaws'])).toBe(true);
    expect(matchesAnswer('jaw', ['Jaws'])).toBe(false);
    expect(matchesAnswer('', ['Jaws'])).toBe(false);
  });
});
