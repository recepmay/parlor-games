'use client';

import { useEffect, useRef, useState } from 'react';

const TICK_MILLISECONDS = 1000;

export interface CountdownOptions {
  durationSeconds: number;
  /** While false the countdown holds its remaining time. */
  isRunning: boolean;
  /** Called once, when the time runs out. */
  onExpire: () => void;
  /**
   * Whether the time stands still while the tab is hidden. On by default, like the arcade games.
   * Turn it off when somebody on another device is waiting for this countdown.
   */
  pausesWhenHidden?: boolean;
  /** Changing this value starts a fresh countdown from the full duration. */
  runKey: number | string;
}

interface Progress {
  elapsedSeconds: number;
  runKey: number | string;
}

/**
 * A whole-second countdown for timed rounds. It counts down only while `isRunning` is
 * true, keeps its place across pauses, and restarts whenever `runKey` changes.
 */
export function useCountdown({
  durationSeconds,
  isRunning,
  onExpire,
  pausesWhenHidden = true,
  runKey,
}: CountdownOptions) {
  const [progress, setProgress] = useState<Progress>({ elapsedSeconds: 0, runKey });
  const latestProgress = useRef<Progress>({ elapsedSeconds: 0, runKey });
  const latestOnExpire = useRef(onExpire);

  useEffect(() => {
    latestOnExpire.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!isRunning) return;

    if (latestProgress.current.runKey !== runKey) {
      latestProgress.current = { elapsedSeconds: 0, runKey };
    }

    const interval = setInterval(() => {
      if (pausesWhenHidden && document.hidden) return;
      const elapsedSeconds = latestProgress.current.elapsedSeconds + 1;
      latestProgress.current = { elapsedSeconds, runKey };
      setProgress(latestProgress.current);

      if (elapsedSeconds >= durationSeconds) {
        clearInterval(interval);
        latestOnExpire.current();
      }
    }, TICK_MILLISECONDS);

    return () => clearInterval(interval);
  }, [durationSeconds, isRunning, pausesWhenHidden, runKey]);

  const elapsedSeconds = progress.runKey === runKey ? progress.elapsedSeconds : 0;

  return { secondsLeft: Math.max(0, durationSeconds - elapsedSeconds) };
}
