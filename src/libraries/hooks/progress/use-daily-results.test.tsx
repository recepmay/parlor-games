// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useDailyResults } from './use-daily-results';

const TODAY = '2027-01-20';

describe('useDailyResults', () => {
  beforeEach(() => window.localStorage.clear());

  it('has a word, a puzzle and a score game for the day', () => {
    const { result } = renderHook(() => useDailyResults(TODAY));

    expect(result.current.challenges.map(({ kind }) => kind)).toEqual(['word', 'puzzle', 'score']);
  });

  it('keeps the first result of the word and the best score', () => {
    const { result } = renderHook(() => useDailyResults(TODAY));

    act(() => {
      result.current.saveDone('word', { label: '4/6', won: true });
      result.current.saveDone('word', { label: '1/6', won: true });
      result.current.saveScore(12);
      result.current.saveScore(7);
    });

    expect(result.current.results.word?.label).toBe('4/6');
    expect(result.current.results.score?.label).toBe('12');
    expect(result.current.results.puzzle).toBeUndefined();
  });

  it('counts a day for the streak when any of the three was played', () => {
    window.localStorage.setItem('bentolino:daily', JSON.stringify({ '2027-01-18': 3 }));
    window.localStorage.setItem(
      'bentolino:daily-done',
      JSON.stringify({ '2027-01-19': { word: { label: 'X/6', won: false } } })
    );

    const { result } = renderHook(() => useDailyResults(TODAY));

    expect(result.current.streak).toBe(2);
  });
});
