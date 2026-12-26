'use client';

import { useMemo } from 'react';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import {
  parseLedger,
  playerLevelOf,
  POINTS_KEY,
  pointsByCategory,
  totalOf,
} from '@/libraries/utilities/progress/points';

/** The points of this device, kept up to date. */
export function usePoints() {
  const text = useStoredText(POINTS_KEY);

  return useMemo(() => {
    const ledger = parseLedger(text);
    const total = totalOf(ledger.byGame);

    return {
      byCategory: pointsByCategory(ledger.byGame),
      ledger,
      playerLevel: playerLevelOf(total),
      total,
    };
  }, [text]);
}
