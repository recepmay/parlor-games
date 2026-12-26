'use client';

import { useCallback, useMemo } from 'react';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { MAX_PARTY_PLAYERS } from '@/libraries/utilities/game/roster';

const STORAGE_KEY = 'bentolino:player-names';
export const PLAYER_NAME_MAX_LENGTH = 16;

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
 * be typed again for the next game. Blank means "use the default name". The list is
 * empty while the page is being built.
 */
export function usePlayerNames() {
  const snapshot = useStoredText(STORAGE_KEY);
  const names = useMemo(() => parseNames(snapshot), [snapshot]);

  const setName = useCallback(
    (position: number, name: string) => {
      const next = Array.from({ length: MAX_PARTY_PLAYERS }, (_, index) => names[index] ?? '');
      next[position] = name.slice(0, PLAYER_NAME_MAX_LENGTH);
      writeStoredText(STORAGE_KEY, JSON.stringify(next));
    },
    [names]
  );

  return { names, setName };
}
