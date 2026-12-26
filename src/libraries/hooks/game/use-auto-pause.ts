'use client';

import { useEffect, useRef } from 'react';

/** Calls `onPause` when the tab is hidden or the window loses focus while `active`. */
export function useAutoPause(active: boolean, onPause: () => void) {
  const callback = useRef(onPause);
  useEffect(() => {
    callback.current = onPause;
  });

  useEffect(() => {
    if (!active) return;

    const pauseIfHidden = () => {
      if (document.hidden) callback.current();
    };

    const pause = () => callback.current();
    document.addEventListener('visibilitychange', pauseIfHidden);
    window.addEventListener('blur', pause);

    return () => {
      document.removeEventListener('visibilitychange', pauseIfHidden);
      window.removeEventListener('blur', pause);
    };
  }, [active]);
}
