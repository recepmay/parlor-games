'use client';

import type { GameResult } from '@/types/game';
import type { Roster } from '@/types/players';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import {
  TABLE_SCORE_KEY,
  tableScoreOf,
  winnerOf,
  withWinner,
} from '@/libraries/utilities/progress/table-score';

/** How often each of the people at this device has won today, over all games. */
export function useTableScore(roster: Roster) {
  const names = roster.map(({ name }) => name);
  const score = tableScoreOf(useStoredText(TABLE_SCORE_KEY), names);

  const countMatch = (result: GameResult) => {
    const winner = winnerOf(result, roster);
    if (winner === undefined) return;
    const next = withWinner(tableScoreOf(readStoredText(TABLE_SCORE_KEY), names), winner);
    writeStoredText(TABLE_SCORE_KEY, JSON.stringify(next));
  };

  return { clearScore: () => writeStoredText(TABLE_SCORE_KEY, ''), countMatch, score };
}
