'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Schedules callbacks that are cancelled automatically on unmount.
 * Returns `later(fn, ms)` which yields a cancel function.
 *
 * In a hidden tab the callback waits until the person is back, so that the computer does not play on
 * and nothing is over before they have seen it. The clocks of the games stand still in the same way.
 */
export function useLater() {
  const cancels = useRef(new Set<() => void>());

  useEffect(() => {
    const active = cancels.current;

    return () => {
      for (const cancel of active) cancel();
    };
  }, []);

  return useCallback((callback: () => void, delayMs: number) => {
    const cancel = () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', runWhenVisible);
      cancels.current.delete(cancel);
    };

    const runWhenVisible = () => {
      if (document.hidden) return;
      cancel();
      callback();
    };

    const timer = setTimeout(() => {
      document.addEventListener('visibilitychange', runWhenVisible);
      runWhenVisible();
    }, delayMs);

    cancels.current.add(cancel);

    return cancel;
  }, []);
}
