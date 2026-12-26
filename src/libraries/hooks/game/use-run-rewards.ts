'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { GameSlug } from '@/libraries/constants/games';
import type { GameResult, Level } from '@/types/game';

import { readRecord } from '@/libraries/hooks/progress/use-record';
import {
  type Achievement,
  type AchievementId,
  readAchievements,
} from '@/libraries/utilities/progress/achievements';
import { noteFinishedGame } from '@/libraries/utilities/progress/activity';
import { dayKeyOf } from '@/libraries/utilities/progress/daily-challenge';
import { type EarnedPoints, earnPoints } from '@/libraries/utilities/progress/points';
import { awardStars, type StarAward, starsForWin } from '@/libraries/utilities/progress/stars';

/** What a finished run brought. */
export interface RunAward extends EarnedPoints {
  /** An achievement that was reached with this run. */
  achievement: AchievementId | null;
  /** The stars of a win against the game itself. */
  stars: null | StarAward;
}

export interface RunRewardsOptions {
  hasLevels: boolean;
  /** True for a daily game of today that was not finished before. */
  isDaily: boolean;
  isOnline: boolean;
  level: Level;
  slug: GameSlug;
}

const reachedIds = (achievements: readonly Achievement[]): readonly AchievementId[] =>
  achievements.filter(({ isReached }) => isReached).map(({ id }) => id);

/** What a finished run brings: points, stars and achievements, and how often in a row it went wrong. */
export function useRunRewards({ hasLevels, isDaily, isOnline, level, slug }: RunRewardsOptions) {
  const [award, setAward] = useState<null | RunAward>(null);
  const [lossesInARow, setLossesInARow] = useState(0);
  const reachedBefore = useRef<readonly AchievementId[]>([]);

  useEffect(() => {
    reachedBefore.current = reachedIds(readAchievements());
  }, []);

  /** To be called once for every run, after it was counted in the record. */
  const reward = useCallback(
    ({ isAssisted, outcome, sizeStep }: GameResult) => {
      noteFinishedGame(slug, outcome);
      const { win: wins } = readRecord(slug);

      // Stars are for playing against the game itself, without help.
      const stars =
        outcome === 'win' && !isOnline && !isAssisted
          ? awardStars(slug, starsForWin({ hasDifficulty: hasLevels, level, wins }), wins - 1)
          : null;

      const terms = {
        isAssisted,
        isDaily,
        isOnline,
        level: hasLevels ? level : null,
        sizeStep,
        slug,
      };

      const earned = earnPoints(outcome, terms, dayKeyOf(new Date()));

      const reached = reachedIds(readAchievements());
      const achievement = reached.find((id) => !reachedBefore.current.includes(id)) ?? null;
      reachedBefore.current = reached;

      setAward({ ...earned, achievement, stars });
      if (outcome === 'lose') setLossesInARow((losses) => losses + 1);
      if (outcome === 'win') setLossesInARow(0);
    },
    [hasLevels, isDaily, isOnline, level, slug]
  );

  const forgetLosses = useCallback(() => setLossesInARow(0), []);

  return { award, forgetLosses, lossesInARow, reward };
}
