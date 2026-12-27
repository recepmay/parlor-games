// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePuzzleResult } from './use-puzzle-result';

const LONGER_THAN_THE_DELAY = 5000;

describe('usePuzzleResult', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('reports nothing while the puzzle is open, and one win with the time once it is solved', () => {
    const onFinish = vi.fn();

    const { rerender } = renderHook(
      ({ isSolved }) =>
        usePuzzleResult({
          gridSize: 7,
          isAssisted: false,
          isSolved,
          onFinish,
          seconds: 83,
          sizeStep: 2,
          summary: 'Solved in 1:23',
        }),
      { initialProps: { isSolved: false } }
    );

    act(() => void vi.advanceTimersByTime(LONGER_THAN_THE_DELAY));
    expect(onFinish).not.toHaveBeenCalled();

    rerender({ isSolved: true });
    rerender({ isSolved: true });
    act(() => void vi.advanceTimersByTime(LONGER_THAN_THE_DELAY));

    expect(onFinish).toHaveBeenCalledExactlyOnceWith({
      gridSize: 7,
      isAssisted: false,
      outcome: 'win',
      seconds: 83,
      shortResult: '1:23',
      sizeStep: 2,
      summary: 'Solved in 1:23',
    });
  });
});
