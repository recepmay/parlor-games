'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { isLevel, type Level, type PlayMode } from '@/types/game';

/** What a person last chose for one game, kept on this device. */
export interface GamePreference {
  difficulty?: Level;
  mode?: PlayMode;
}

const CHANGE_EVENT = 'bentolino:game-preference-changed';
const PLAY_MODES: readonly PlayMode[] = ['solo', 'cpu', 'local', 'party', 'online'];

const storageKeyFor = (slug: string) => `bentolino:preference:${slug}`;

// It listens to its own event and not to every change of the storage: a choice made in another tab
// must not restart the game that is being played in this one.
const subscribe = (notify: () => void) => {
  window.addEventListener(CHANGE_EVENT, notify);

  return () => window.removeEventListener(CHANGE_EVENT, notify);
};

/** Storage can hold anything, so each value is checked before it is used. */
export function parseGamePreference(snapshot: string): GamePreference {
  if (snapshot === '') return {};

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
    () => readStoredText(storageKeyFor(slug)),
    () => ''
  );

  const preference = useMemo(() => parseGamePreference(snapshot), [snapshot]);

  const savePreference = useCallback(
    (change: GamePreference) => {
      const next = { ...parseGamePreference(readStoredText(storageKeyFor(slug))), ...change };
      writeStoredText(storageKeyFor(slug), JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [slug]
  );

  return { preference, savePreference };
}
