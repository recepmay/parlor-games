'use client';

import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

const supportsMediaQueries = () => typeof window.matchMedia === 'function';

/**
 * True when the player asked the system for less motion. Games keep the motion that
 * the rules depend on and drop decoration such as screen shake, flashes and parallax.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => supportsMediaQueries() && window.matchMedia(QUERY).matches,
    () => false
  );
}

function subscribe(onChange: () => void) {
  if (!supportsMediaQueries()) return () => undefined;
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
