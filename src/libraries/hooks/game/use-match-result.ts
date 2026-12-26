'use client';

import { useEffect } from 'react';

import type { GameResult } from '@/types/game';

import { useLater } from '@/libraries/hooks/browser/use-later';

const RESULT_DELAY_MS = 900;

/**
 * Reports a finished match to the game template after the final position has been on
 * screen for a moment. Pass `null` while the match is still being played. The result
 * should only change when the match does, so that it is reported once.
 */
export function useMatchResult(result: GameResult | null, onFinish: (result: GameResult) => void) {
  const later = useLater();

  useEffect(() => {
    if (!result) return;

    return later(() => onFinish(result), RESULT_DELAY_MS);
  }, [result, onFinish, later]);
}
