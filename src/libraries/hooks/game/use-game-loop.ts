'use client';

import { useEffect, useRef } from 'react';

/**
 * Runs `onFrame(deltaMs, nowMs)` on every animation frame while `active` is true.
 * The callback may change every render without restarting the loop.
 */
export function useGameLoop(onFrame: (deltaMs: number, nowMs: number) => void, active: boolean) {
  const frame = useRef(onFrame);
  useEffect(() => {
    frame.current = onFrame;
  });

  useEffect(() => {
    if (!active) return;
    let id = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(now - last, 100); // clamp after tab switches
      last = now;
      frame.current(delta, now);
      id = requestAnimationFrame(tick);
    };

    id = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(id);
  }, [active]);
}
