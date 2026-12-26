'use client';

import { useMemo } from 'react';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import {
  parsePlayerNames,
  PLAYER_NAMES_KEY,
  writePlayerName,
} from '@/libraries/utilities/progress/player-names';

export { PLAYER_NAME_MAX_LENGTH } from '@/libraries/utilities/progress/player-names';

/**
 * The names people typed for the seats at the table, kept on this device so they do not have to
 * be typed again for the next game. Blank means "use the default name". The list is
 * empty while the page is being built.
 */
export function usePlayerNames() {
  const snapshot = useStoredText(PLAYER_NAMES_KEY);
  const names = useMemo(() => parsePlayerNames(snapshot), [snapshot]);

  return { names, setName: writePlayerName };
}
