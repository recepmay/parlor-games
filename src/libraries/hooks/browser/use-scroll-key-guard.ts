'use client';

import { useEffect } from 'react';

const SCROLL_KEYS = [' ', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'];
const CONTROLS = 'a, button, input, select, summary, textarea, [contenteditable]';
const GUARD_MILLISECONDS = 2000;

/**
 * Many games are played with keys that otherwise scroll the page. When such a game ends, people press
 * them once or twice more, and the page would jump away from the result. So for a moment after a game
 * used a key, and as long as a key is still held, these keys do nothing.
 */
export function useScrollKeyGuard() {
  useEffect(() => {
    let lastUsedAt = -Infinity;
    const heldKeys = new Set<string>();

    const guard = (event: KeyboardEvent) => {
      if (event.target instanceof Element && event.target.closest(CONTROLS)) return;
      const { key } = event;
      const isJustPlayed = Date.now() - lastUsedAt < GUARD_MILLISECONDS;

      if (
        !event.defaultPrevented &&
        SCROLL_KEYS.includes(key) &&
        (isJustPlayed || (event.repeat && heldKeys.has(key)))
      ) {
        event.preventDefault();

        return;
      }

      // The game may listen after this. Only once all have heard the key is it known who used it.
      setTimeout(() => {
        if (!event.defaultPrevented) return;
        lastUsedAt = Date.now();
        heldKeys.add(key);
      });
    };

    const release = (event: KeyboardEvent) => heldKeys.delete(event.key);

    window.addEventListener('keydown', guard);
    window.addEventListener('keyup', release);

    return () => {
      window.removeEventListener('keydown', guard);
      window.removeEventListener('keyup', release);
    };
  }, []);
}
