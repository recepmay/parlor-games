'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { MAX_PARTY_PLAYERS } from '@/libraries/utilities/roster';

const STORAGE_KEY = 'parlor:player-names';
const NAME_MAX_LENGTH = 16;
const CHANGE_EVENT = 'parlor:player-names-changed';
const EMPTY_SNAPSHOT = '';

const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGE_EVENT, notify);
  window.addEventListener('storage', notify);
  return () => {
    window.removeEventListener(CHANGE_EVENT, notify);
    window.removeEventListener('storage', notify);
  };
};

const readSnapshot = (): string => {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY_SNAPSHOT;
  } catch {
    return EMPTY_SNAPSHOT;
  }
};

const parseNames = (snapshot: string): string[] => {
  try {
    const parsed: unknown = snapshot ? JSON.parse(snapshot) : [];
    return Array.isArray(parsed)
      ? parsed.slice(0, MAX_PARTY_PLAYERS).map((name) => (typeof name === 'string' ? name : ''))
      : [];
  } catch {
    return [];
  }
};

/**
 * The names people typed for the seats at the table, kept on this device so they do not have to
 * be typed again for the next game. Blank means "use the default name". Reading goes through
 * `useSyncExternalStore`, so the server and the first client render agree on an empty list.
 */
export function usePlayerNames() {
  const snapshot = useSyncExternalStore(subscribe, readSnapshot, () => EMPTY_SNAPSHOT);
  const names = useMemo(() => parseNames(snapshot), [snapshot]);

  const setName = useCallback(
    (position: number, name: string) => {
      const next = Array.from({ length: MAX_PARTY_PLAYERS }, (_, index) => names[index] ?? '');
      next[position] = name.slice(0, NAME_MAX_LENGTH);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Private mode: the names only last until the page is closed.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [names]
  );

  return { names, setName };
}

export { NAME_MAX_LENGTH as PLAYER_NAME_MAX_LENGTH };
