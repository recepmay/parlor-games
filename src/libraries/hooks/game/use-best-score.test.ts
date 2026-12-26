// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useBestScore } from './use-best-score';

beforeEach(() => window.localStorage.clear());

describe('useBestScore', () => {
  it('starts at zero when nothing is stored', () => {
    const { result } = renderHook(() => useBestScore('test-game'));

    expect(result.current.best).toBe(0);
  });

  it('keeps and reports only scores that beat the best', () => {
    const { result } = renderHook(() => useBestScore('test-game'));

    let beatBest = false;
    act(() => {
      beatBest = result.current.submit(12);
    });
    expect(beatBest).toBe(true);
    expect(result.current.best).toBe(12);

    act(() => {
      beatBest = result.current.submit(12);
    });
    expect(beatBest).toBe(false);
    act(() => {
      beatBest = result.current.submit(5);
    });
    expect(beatBest).toBe(false);
    expect(result.current.best).toBe(12);
  });

  it('remembers the best score between visits and keeps keys apart', () => {
    const first = renderHook(() => useBestScore('test-game:easy'));
    act(() => {
      first.result.current.submit(30);
    });

    const again = renderHook(() => useBestScore('test-game:easy'));
    const otherDifficulty = renderHook(() => useBestScore('test-game:hard'));

    expect(again.result.current.best).toBe(30);
    expect(otherDifficulty.result.current.best).toBe(0);
  });

  it('ignores a damaged stored value', () => {
    window.localStorage.setItem('bentolino:best:test-game', 'not a number');

    const { result } = renderHook(() => useBestScore('test-game'));

    expect(result.current.best).toBe(0);
  });

  it('keeps nothing without a key', () => {
    const { result } = renderHook(() => useBestScore(undefined));

    let beatBest = true;
    act(() => {
      beatBest = result.current.submit(50);
    });

    expect(beatBest).toBe(false);
    expect(result.current.best).toBe(0);
    expect(window.localStorage.length).toBe(0);
  });
});
