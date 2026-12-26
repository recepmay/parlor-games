// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLater } from './use-later';

const setTabHidden = (isHidden: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(isHidden);
  document.dispatchEvent(new Event('visibilitychange'));
};

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('useLater', () => {
  it('runs the callback after the delay', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useLater());

    result.current(callback, 500);
    vi.advanceTimersByTime(499);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('waits until the person is back when the tab is hidden', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useLater());
    result.current(callback, 500);

    setTabHidden(true);
    vi.advanceTimersByTime(5000);
    expect(callback).not.toHaveBeenCalled();

    setTabHidden(false);
    expect(callback).toHaveBeenCalledTimes(1);
    setTabHidden(false);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('can be cancelled, also while it waits for the person', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useLater());
    const cancel = result.current(callback, 500);
    setTabHidden(true);
    vi.advanceTimersByTime(1000);

    cancel();
    setTabHidden(false);

    expect(callback).not.toHaveBeenCalled();
  });

  it('is cancelled when the component goes away', () => {
    const callback = vi.fn();
    const { result, unmount } = renderHook(() => useLater());
    result.current(callback, 500);
    setTabHidden(true);
    vi.advanceTimersByTime(1000);

    unmount();
    setTabHidden(false);

    expect(callback).not.toHaveBeenCalled();
  });
});
