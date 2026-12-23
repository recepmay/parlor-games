'use client';

import { useEffect, useState } from 'react';

/**
 * Counts whole seconds while `running` is true. The interval is cleared when it
 * stops or the component unmounts, and the count is kept when it pauses. Time spent in
 * another tab is not counted.
 */
export function useStopwatch(running: boolean): number {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      if (!document.hidden) setSeconds((current) => current + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [running]);

  return seconds;
}
