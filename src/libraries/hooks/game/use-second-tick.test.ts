// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSecondTick } from './use-second-tick';

const wait = (milliseconds: number) => act(() => void vi.advanceTimersByTime(milliseconds));

const start = (onSecond: () => void) =>
  renderHook(({ isRunning, roundKey }) => useSecondTick({ isRunning, onSecond, roundKey }), {
    initialProps: { isRunning: true, roundKey: 1 },
  });

describe('useSecondTick', () => {
  beforeEach(() => void vi.useFakeTimers());

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('calls once a second while it runs', () => {
    const onSecond = vi.fn();
    const { rerender } = start(onSecond);

    wait(3500);
    expect(onSecond).toHaveBeenCalledTimes(3);

    rerender({ isRunning: false, roundKey: 1 });
    wait(5000);
    expect(onSecond).toHaveBeenCalledTimes(3);
  });

  it('begins a full second again with every round', () => {
    const onSecond = vi.fn();
    const { rerender } = start(onSecond);

    wait(900);
    rerender({ isRunning: true, roundKey: 2 });
    wait(900);
    expect(onSecond).not.toHaveBeenCalled();

    wait(100);
    expect(onSecond).toHaveBeenCalledOnce();
  });

  it('calls the newest function without starting the second again', () => {
    const first = vi.fn();
    const second = vi.fn();

    const { rerender } = renderHook(
      ({ onSecond }) => useSecondTick({ isRunning: true, onSecond }),
      { initialProps: { onSecond: first } }
    );

    wait(600);
    rerender({ onSecond: second });
    wait(400);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it('stands still while the tab is hidden', () => {
    const onSecond = vi.fn();
    start(onSecond);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);

    wait(3000);

    expect(onSecond).not.toHaveBeenCalled();
  });
});
