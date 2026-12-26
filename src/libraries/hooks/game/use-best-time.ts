'use client';

import { useCallback, useRef, useState } from 'react';

const storageKeyFor = (key: string) => `bentolino:best-time:${key}`;

/**
 * The lowest time ever reached for a key, kept in localStorage. It is the counterpart of
 * `useBestScore` for results where less is better. `submit` reports whether the time beat
 * the previous best. Without a key nothing is kept.
 */
export function useBestTime(key: string | undefined) {
  const [best, setBest] = useState<null | number>(() => (key === undefined ? null : readBest(key)));
  const bestRef = useRef(best);

  const submit = useCallback(
    (time: number): boolean => {
      if (key === undefined || (bestRef.current !== null && time >= bestRef.current)) return false;
      bestRef.current = time;
      setBest(time);

      try {
        window.localStorage.setItem(storageKeyFor(key), String(time));
      } catch {
        // Private mode or a full disk: the best time only lasts for this visit.
      }

      return true;
    },
    [key]
  );

  return { best, submit };
}

function readBest(key: string): null | number {
  try {
    const stored = window.localStorage.getItem(storageKeyFor(key));
    if (stored === null) return null;
    const parsed = Number(stored);

    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}
