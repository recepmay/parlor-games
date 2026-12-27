'use client';

import { useCallback, useRef, useState } from 'react';

import { keepBestTime, readBestTime } from '@/libraries/utilities/progress/best-times';

/**
 * The lowest time ever reached for a key, kept in localStorage. It is the counterpart of
 * `useBestScore` for results where less is better. `submit` reports whether the time beat
 * the previous best. Without a key nothing is kept.
 */
export function useBestTime(key: string | undefined) {
  const [best, setBest] = useState<null | number>(() =>
    key === undefined ? null : readBestTime(key)
  );

  const bestRef = useRef(best);

  const submit = useCallback(
    (time: number): boolean => {
      if (key === undefined || (bestRef.current !== null && time >= bestRef.current)) return false;
      bestRef.current = time;
      setBest(time);
      keepBestTime(key, time);

      return true;
    },
    [key]
  );

  return { best, submit };
}
