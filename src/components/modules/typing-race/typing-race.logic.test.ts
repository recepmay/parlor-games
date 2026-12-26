import { describe, expect, it } from 'vitest';

import {
  charactersPerSecond,
  correctPrefixLength,
  isComplete,
  wordsPerMinute,
} from './typing-race.logic';

describe('typing race', () => {
  it('counts how much of the phrase is typed correctly', () => {
    expect(correctPrefixLength('hello world', 'hello')).toBe(5);
    expect(correctPrefixLength('hello world', 'help')).toBe(3);
    expect(correctPrefixLength('hi', 'hi there')).toBe(2);
  });

  it('only completes on an exact match', () => {
    expect(isComplete('go now', 'go now')).toBe(true);
    expect(isComplete('go now', 'go no')).toBe(false);
    expect(isComplete('go now', 'go nox')).toBe(false);
  });

  it('converts typing speed using five characters per word', () => {
    expect(charactersPerSecond(60)).toBe(5);
    expect(wordsPerMinute(50, 60000)).toBe(10);
    expect(wordsPerMinute(10, 0)).toBe(0);
  });
});
