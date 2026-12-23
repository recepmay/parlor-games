'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { isLevel, type Level, type PlayMode } from '@/types/game';

/** What a person last chose for one game, kept on this device. */
export interface GamePreference {
  difficulty?: Level;
  mode?: PlayMode;
}

const CHANGE_EVENT = 'parlor:game-preference-changed';
const EMPTY_SNAPSHOT = '';
const PLAY_MODES: readonly PlayMode[] = ['solo', 'cpu', 'local', 'party', 'online'];

const storageKeyFor = (slug: string) => `parlor:preference:${slug}`;

// Only changes made in this tab count. Another tab must not restart a game that is being played.
const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGE_EVENT, notify);
  return () => window.removeEventListener(CHANGE_EVENT, notify);
};

const readSnapshot = (slug: string): string => {
  try {
    return window.localStorage.getItem(storageKeyFor(slug)) ?? EMPTY_SNAPSHOT;
  } catch {
    return EMPTY_SNAPSHOT;
  }
};

/** Storage can hold anything, so each value is checked before it is used. */
export function parseGamePreference(snapshot: string): GamePreference {
  if (snapshot === EMPTY_SNAPSHOT) return {};
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (typeof parsed !== 'object' || parsed === null) return {};
    const { difficulty, mode } = parsed as { difficulty?: unknown; mode?: unknown };
    return {
      difficulty: typeof difficulty === 'string' && isLevel(difficulty) ? difficulty : undefined,
      mode: PLAY_MODES.find((candidate) => candidate === mode),
    };
  } catch {
    return {};
  }
}

/** Remembers the difficulty and mode chosen for a game, so the next visit starts the same way. */
export function useGamePreference(slug: string) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => readSnapshot(slug),
    () => EMPTY_SNAPSHOT
  );
  const preference = useMemo(() => parseGamePreference(snapshot), [snapshot]);

  const savePreference = useCallback(
    (change: GamePreference) => {
      const next = { ...parseGamePreference(readSnapshot(slug)), ...change };
      try {
        window.localStorage.setItem(storageKeyFor(slug), JSON.stringify(next));
      } catch {
        // Private mode: the choice only lasts for this visit.
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [slug]
  );

  return { preference, savePreference };
}
