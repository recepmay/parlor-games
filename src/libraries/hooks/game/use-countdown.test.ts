// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCountdown } from './use-countdown';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

describe('useCountdown', () => {
  it('counts down one second at a time', () => {
    const { result } = renderHook(() =>
      useCountdown({ durationSeconds: 10, isRunning: true, onExpire: vi.fn(), runKey: 1 })
    );

    expect(result.current.secondsLeft).toBe(10);
    advanceSeconds(3);
    expect(result.current.secondsLeft).toBe(7);
  });

  it('calls onExpire once when the time runs out and stops at zero', () => {
    const onExpire = vi.fn();

    const { result } = renderHook(() =>
      useCountdown({ durationSeconds: 3, isRunning: true, onExpire, runKey: 1 })
    );

    advanceSeconds(10);

    expect(result.current.secondsLeft).toBe(0);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('stands still while the tab is hidden, unless somebody is waiting for it', () => {
    const isHidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    const options = { durationSeconds: 10, isRunning: true, onExpire: vi.fn(), runKey: 1 };
    const alone = renderHook(() => useCountdown(options));
    const awaited = renderHook(() => useCountdown({ ...options, pausesWhenHidden: false }));

    advanceSeconds(4);
    expect(alone.result.current.secondsLeft).toBe(10);
    expect(awaited.result.current.secondsLeft).toBe(6);

    isHidden.mockReturnValue(false);
    advanceSeconds(2);
    expect(alone.result.current.secondsLeft).toBe(8);
    isHidden.mockRestore();
  });

  it('holds the remaining time while paused and carries on afterwards', () => {
    const { rerender, result } = renderHook(
      ({ isRunning }) =>
        useCountdown({ durationSeconds: 10, isRunning, onExpire: vi.fn(), runKey: 1 }),
      { initialProps: { isRunning: true } }
    );

    advanceSeconds(4);

    rerender({ isRunning: false });
    advanceSeconds(20);
    expect(result.current.secondsLeft).toBe(6);

    rerender({ isRunning: true });
    advanceSeconds(2);
    expect(result.current.secondsLeft).toBe(4);
  });

  it('starts over from the full duration when the run key changes', () => {
    const { rerender, result } = renderHook(
      ({ runKey }) =>
        useCountdown({ durationSeconds: 10, isRunning: true, onExpire: vi.fn(), runKey }),
      { initialProps: { runKey: 1 } }
    );

    advanceSeconds(6);

    rerender({ runKey: 2 });

    expect(result.current.secondsLeft).toBe(10);
    advanceSeconds(1);
    expect(result.current.secondsLeft).toBe(9);
  });

  it('does not count while it has not been started', () => {
    const onExpire = vi.fn();

    const { result } = renderHook(() =>
      useCountdown({ durationSeconds: 2, isRunning: false, onExpire, runKey: 1 })
    );

    advanceSeconds(30);

    expect(result.current.secondsLeft).toBe(2);
    expect(onExpire).not.toHaveBeenCalled();
  });
});
