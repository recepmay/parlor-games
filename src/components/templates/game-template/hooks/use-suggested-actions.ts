'use client';

import type { ResultAction } from '@/components/molecules/result-panel/result-panel';
import type { GameSlug } from '@/libraries/constants/games';
import type { GameResult, Level } from '@/types/game';

import { hasFiveLevels } from '@/libraries/constants/level-games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useChallengeShare } from '@/libraries/hooks/progress/use-challenge-share';
import { canBeChallenge } from '@/libraries/utilities/progress/challenge-link';
import { suggestLevel } from '@/libraries/utilities/progress/next-level';
import { DIFFICULTIES, LEVELS } from '@/types/game';

interface SuggestedActionsOptions {
  difficulty: Level;
  hasLevelChoice: boolean;
  lossesInARow: number;
  onLevelChange: (level: Level) => void;
  result: GameResult | null;
  /** Decides the course of the run, so that a friend can be sent the same one. */
  seed: number;
  slug: GameSlug;
  starCount: number;
}

/**
 * What to offer beside playing again after a run against the game: another level when it was too
 * easy or too hard, otherwise sending the score to a friend. At most one thing, and only when it
 * makes sense now.
 */
export function useSuggestedActions({
  difficulty,
  hasLevelChoice,
  lossesInARow,
  onLevelChange,
  result,
  seed,
  slug,
  starCount,
}: SuggestedActionsOptions): readonly ResultAction[] {
  const { t } = useT();
  const { isCopied, share } = useChallengeShare();

  if (!result) return [];

  const level = hasLevelChoice
    ? suggestLevel({
        level: difficulty,
        levels: hasFiveLevels(slug) ? LEVELS : DIFFICULTIES,
        lossesInARow,
        outcome: result.outcome,
        stars: starCount,
      })
    : null;

  if (level) {
    return [
      {
        icon: 'play',
        label: t('result.tryLevel', { level: t(`difficulty.${level}`) }),
        onClick: () => onLevelChange(level),
      },
    ];
  }

  const { score } = result;
  if (!canBeChallenge(slug) || !score) return [];

  return [
    {
      icon: 'share',
      label: isCopied ? t('daily.shared') : t('challenge.send'),
      onClick: () => share({ level: difficulty, score, seed, slug }),
    },
  ];
}
