'use client';

import { useSyncExternalStore } from 'react';

/** The width from which settings and game stand side by side: `$breakpoint-large`. */
const WIDE_SCREEN_QUERY = '(min-width: 72rem)';

const wideScreen = () =>
  typeof window.matchMedia === 'function' ? window.matchMedia(WIDE_SCREEN_QUERY) : undefined;

/** True when the game has the two-column layout. For games that arrange their board differently there. */
export function useWideScreen(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => wideScreen()?.matches ?? false,
    () => false
  );
}

function subscribe(notify: () => void) {
  const query = wideScreen();
  query?.addEventListener('change', notify);

  return () => query?.removeEventListener('change', notify);
}
