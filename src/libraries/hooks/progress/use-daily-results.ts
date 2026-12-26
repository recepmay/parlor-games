'use client';

import { useCallback, useMemo } from 'react';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import {
  challengeFor,
  DAILY_DONE_KEY,
  DAILY_KINDS,
  DAILY_SCORES_KEY,
  type DailyDone,
  type DailyKind,
  parseDailyDone,
  parseDailyScores,
  streakOf,
} from '@/libraries/utilities/progress/daily-challenge';

export type DailyResults = Readonly<Partial<Record<DailyKind, DailyDone>>>;

/** The daily games of this device: what was finished on a day, and how many days in a row were played. */
export function useDailyResults(dayKey: string) {
  const scoresText = useStoredText(DAILY_SCORES_KEY);
  const doneText = useStoredText(DAILY_DONE_KEY);
  const scores = useMemo(() => parseDailyScores(scoresText), [scoresText]);
  const doneDays = useMemo(() => parseDailyDone(doneText), [doneText]);

  const results: DailyResults = useMemo(() => {
    const score = scores[dayKey];

    return {
      ...doneDays[dayKey],
      ...(score !== undefined && { score: { label: String(score), won: true } }),
    };
  }, [dayKey, doneDays, scores]);

  /** A score can be improved all day. */
  const saveScore = useCallback(
    (score: number) => {
      const earlier = parseDailyScores(readStoredText(DAILY_SCORES_KEY));
      if ((earlier[dayKey] ?? -1) >= score) return;
      writeStoredText(DAILY_SCORES_KEY, JSON.stringify({ ...earlier, [dayKey]: score }));
    },
    [dayKey]
  );

  /** For the word and the puzzle the first time counts, because afterwards the answer is known. */
  const saveDone = useCallback(
    (kind: 'puzzle' | 'word', done: DailyDone) => {
      const earlier = parseDailyDone(readStoredText(DAILY_DONE_KEY));
      if (earlier[dayKey]?.[kind]) return;
      writeStoredText(
        DAILY_DONE_KEY,
        JSON.stringify({ ...earlier, [dayKey]: { ...earlier[dayKey], [kind]: done } })
      );
    },
    [dayKey]
  );

  return {
    challenges: useMemo(
      () => DAILY_KINDS.map((kind) => ({ kind, ...challengeFor(dayKey, kind) })),
      [dayKey]
    ),
    results,
    saveDone,
    saveScore,
    streak: streakOf([...Object.keys(scores), ...Object.keys(doneDays)], dayKey),
  };
}
