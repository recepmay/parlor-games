'use client';

import { useMemo } from 'react';

import type { GameResult } from '@/types/game';

import { useMatchResult } from '@/libraries/hooks/game/use-match-result';
import { formatClock } from '@/libraries/utilities/game/clock';

export interface PuzzleResultOptions {
  /** True when a hint was used. */
  isAssisted: boolean;
  isSolved: boolean;
  onFinish: (result: GameResult) => void;
  /** How long it took. The stopwatch has to stop once the puzzle is solved. */
  seconds: number;
  /** How many steps the grid is above the smallest one. */
  sizeStep: number;
  /** Already translated. */
  summary: string;
}

/** Reports a solved puzzle. A puzzle cannot be lost, and its time is what people compare. */
export function usePuzzleResult({
  isAssisted,
  isSolved,
  onFinish,
  seconds,
  sizeStep,
  summary,
}: PuzzleResultOptions) {
  const result = useMemo<GameResult | null>(
    () =>
      isSolved
        ? { isAssisted, outcome: 'win', shortResult: formatClock(seconds), sizeStep, summary }
        : null,
    [isAssisted, isSolved, seconds, sizeStep, summary]
  );

  useMatchResult(result, onFinish);
}
