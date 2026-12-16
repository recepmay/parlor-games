'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Schedules callbacks that are cancelled automatically on unmount.
 * Returns `later(fn, ms)` which yields a cancel function.
 */
export function useLater() {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const active = timers.current;
    return () => {
      active.forEach(clearTimeout);
      active.clear();
    };
  }, []);

  return useCallback((callback: () => void, delayMs: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      callback();
    }, delayMs);
    timers.current.add(id);
    return () => {
      clearTimeout(id);
      timers.current.delete(id);
    };
  }, []);
}
