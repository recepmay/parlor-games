'use client';

import { useCallback, useRef, useState } from 'react';

const storageKeyFor = (key: string) => `bentolino:best:${key}`;

/**
 * The highest score ever reached for a key, kept in localStorage. `submit` reports
 * whether the score beat the previous best. Games are client-only, so reading storage
 * in the initial state is safe. Without a key nothing is kept, which suits games
 * between two players, where there is no personal best.
 */
export function useBestScore(key: string | undefined) {
  const [best, setBest] = useState(() => (key === undefined ? 0 : readBest(key)));
  const bestRef = useRef(best);

  const submit = useCallback(
    (score: number): boolean => {
      if (key === undefined || score <= bestRef.current) return false;
      bestRef.current = score;
      setBest(score);

      try {
        window.localStorage.setItem(storageKeyFor(key), String(score));
      } catch {
        // Private mode or a full disk: the best score only lasts for this visit.
      }

      return true;
    },
    [key]
  );

  return { best, submit };
}

function readBest(key: string): number {
  try {
    const stored = Number(window.localStorage.getItem(storageKeyFor(key)));

    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}
