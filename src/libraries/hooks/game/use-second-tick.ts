'use client';

import { useEffect, useRef } from 'react';

import { startVisibleInterval } from '@/libraries/utilities/browser/visible-interval';

const ONE_SECOND_MILLISECONDS = 1000;

export interface SecondTickOptions {
  isRunning: boolean;
  onSecond: () => void;
  /** Changing this value begins a full second again, for a new round. */
  roundKey?: number | string;
}

/** Calls `onSecond` once a second while `isRunning` is true, but not while the tab is hidden. */
export function useSecondTick({ isRunning, onSecond, roundKey }: SecondTickOptions) {
  const latestOnSecond = useRef(onSecond);

  useEffect(() => {
    latestOnSecond.current = onSecond;
  }, [onSecond]);

  useEffect(() => {
    if (!isRunning) return;

    return startVisibleInterval(() => latestOnSecond.current(), ONE_SECOND_MILLISECONDS);
  }, [isRunning, roundKey]);
}
