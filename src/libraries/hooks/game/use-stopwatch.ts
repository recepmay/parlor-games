'use client';

import { useState } from 'react';

import { useSecondTick } from './use-second-tick';

/**
 * Counts whole seconds while `running` is true. The interval is cleared when it
 * stops or the component unmounts, and the count is kept when it pauses. Time spent in
 * another tab is not counted. A run that goes on later starts at `startSeconds`.
 */
export function useStopwatch(running: boolean, startSeconds = 0): number {
  const [seconds, setSeconds] = useState(startSeconds);

  useSecondTick({
    isRunning: running,
    onSecond: () => setSeconds((current) => current + 1),
  });

  return seconds;
}
