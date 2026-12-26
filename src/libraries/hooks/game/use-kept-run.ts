'use client';

import { useEffect, useRef, useState } from 'react';

import type { RunProgress } from '@/types/game';

import { hasSameShape } from '@/libraries/utilities/data/same-shape';

/**
 * Keeps a run after every move, so that it goes on after the page was closed. Give it null while
 * there is nothing worth keeping: before the first move and once the run is over. The seconds are
 * kept with each move and when the page is put away, not every second.
 */
export function useKeepRun(
  progress: RunProgress | undefined,
  position: null | object,
  seconds?: number
) {
  const positionText = position && JSON.stringify(position);
  const latestSeconds = useRef(seconds);
  useEffect(() => {
    latestSeconds.current = seconds;
  });

  useEffect(() => {
    if (!progress || positionText === null) return;

    const keep = () => {
      const kept = JSON.parse(positionText) as object;
      progress.write(
        latestSeconds.current === undefined
          ? positionText
          : JSON.stringify({ ...kept, seconds: latestSeconds.current })
      );
    };

    const keepWhenHidden = () => {
      if (document.hidden) keep();
    };

    keep();
    document.addEventListener('visibilitychange', keepWhenHidden);

    return () => document.removeEventListener('visibilitychange', keepWhenHidden);
  }, [positionText, progress]);
}

/** Where a run starts: at the position that was kept, or at a fresh one. Read once, for the first render. */
export function useRunStart<Position extends object>(
  progress: RunProgress | undefined,
  createFresh: () => Position,
  /** What a kept position looks like, for a game whose fresh one is still empty. */
  createExample = createFresh
): Position {
  const [start] = useState(() => {
    const fresh = createFresh();

    try {
      const kept: unknown = JSON.parse(progress?.read() || 'null');

      return kept !== null && hasSameShape(createExample(), kept) ? kept : fresh;
    } catch {
      return fresh;
    }
  });

  return start;
}
