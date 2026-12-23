'use client';

import { useCallback, useMemo } from 'react';

import { parseDailyScores, streakOf } from '@/libraries/utilities/daily-challenge';
import { readStoredText, writeStoredText } from '@/libraries/utilities/stored-text';

import { useStoredText } from './use-stored-text';

const STORAGE_KEY = 'parlor:daily';

/** The daily scores of this device: the best one of a day, and how many days in a row were played. */
export function useDailyScores(dayKey: string) {
  const text = useStoredText(STORAGE_KEY);
  const scores = useMemo(() => parseDailyScores(text), [text]);

  const saveScore = useCallback(
    (score: number) => {
      const earlier = parseDailyScores(readStoredText(STORAGE_KEY));
      if ((earlier[dayKey] ?? -1) >= score) return;
      writeStoredText(STORAGE_KEY, JSON.stringify({ ...earlier, [dayKey]: score }));
    },
    [dayKey]
  );

  return {
    best: scores[dayKey],
    playedDayCount: Object.keys(scores).length,
    saveScore,
    streak: streakOf(scores, dayKey),
  };
}
