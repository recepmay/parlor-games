// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { parseGamePreference, useGamePreference } from './use-game-preference';

beforeEach(() => window.localStorage.clear());

describe('parseGamePreference', () => {
  it('reads a stored choice', () => {
    expect(parseGamePreference('{"difficulty":"hard","mode":"local"}')).toEqual({
      difficulty: 'hard',
      mode: 'local',
    });
  });

  it('ignores values that are not a level or a mode', () => {
    expect(parseGamePreference('{"difficulty":"impossible","mode":7}')).toEqual({});
    expect(parseGamePreference('not json')).toEqual({});
    expect(parseGamePreference('null')).toEqual({});
  });
});

describe('useGamePreference', () => {
  it('starts empty and keeps what is saved for the next visit', () => {
    const { result } = renderHook(() => useGamePreference('sudoku'));
    expect(result.current.preference).toEqual({});

    act(() => result.current.savePreference({ difficulty: 'hard' }));

    expect(result.current.preference.difficulty).toBe('hard');
    const nextVisit = renderHook(() => useGamePreference('sudoku'));
    expect(nextVisit.result.current.preference.difficulty).toBe('hard');
  });

  it('keeps the earlier choice when only the other one changes', () => {
    const { result } = renderHook(() => useGamePreference('reversi'));

    act(() => result.current.savePreference({ difficulty: 'easy' }));
    act(() => result.current.savePreference({ mode: 'local' }));

    expect(result.current.preference).toEqual({ difficulty: 'easy', mode: 'local' });
  });

  it('keeps each game apart', () => {
    const sudoku = renderHook(() => useGamePreference('sudoku'));
    act(() => sudoku.result.current.savePreference({ difficulty: 'hard' }));

    const reversi = renderHook(() => useGamePreference('reversi'));

    expect(reversi.result.current.preference).toEqual({});
  });
});
