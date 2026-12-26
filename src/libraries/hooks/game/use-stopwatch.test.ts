// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useStopwatch } from './use-stopwatch';

const wait = (milliseconds: number) => act(() => void vi.advanceTimersByTime(milliseconds));

describe('useStopwatch', () => {
  beforeEach(() => void vi.useFakeTimers());

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('counts whole seconds, and keeps the count while it is stopped', () => {
    const { rerender, result } = renderHook(({ isRunning }) => useStopwatch(isRunning), {
      initialProps: { isRunning: true },
    });

    wait(3500);
    expect(result.current).toBe(3);

    rerender({ isRunning: false });
    wait(5000);
    expect(result.current).toBe(3);

    rerender({ isRunning: true });
    wait(1000);
    expect(result.current).toBe(4);
  });

  it('does not count the time spent in another tab', () => {
    const { result } = renderHook(() => useStopwatch(true));
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);

    wait(5000);

    expect(result.current).toBe(0);
  });
});
