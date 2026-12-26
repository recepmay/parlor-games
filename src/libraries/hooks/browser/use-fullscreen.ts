'use client';

import { useEffect, useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  document.addEventListener('fullscreenchange', onChange);

  return () => document.removeEventListener('fullscreenchange', onChange);
};

/** Fills the screen with the page, without the bars of the browser. Not every phone can do it. */
export function useFullscreen() {
  const isFullscreen = useSyncExternalStore(
    subscribe,
    () => Boolean(document.fullscreenElement),
    () => false
  );

  const isSupported = useSyncExternalStore(
    subscribe,
    () => Boolean(document.fullscreenEnabled),
    () => false
  );

  // It belongs to the game: other pages are shown in the normal window again.
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    },
    []
  );

  const toggle = () => {
    const change = isFullscreen
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();

    // A browser may refuse. The game goes on in the window it is in.
    void change.catch(() => undefined);
  };

  return { isFullscreen, isSupported, toggle };
}
