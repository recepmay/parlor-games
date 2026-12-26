'use client';

import { addressOf } from '@/libraries/constants/site-address';
import { useT } from '@/libraries/contexts/i18n-context';
import { useShareText } from '@/libraries/hooks/browser/use-share-text';
import { type Challenge, challengeHref } from '@/libraries/utilities/progress/challenge-link';

/** Sends a friend the run that was just played, with the score to beat. */
export function useChallengeShare() {
  const { t } = useT();
  const { isCopied, share: shareText } = useShareText();

  const share = (challenge: Challenge) => {
    const text = t('challenge.shareText', {
      game: t(`games.${challenge.slug}.title`),
      score: challenge.score,
    });

    void shareText(text, addressOf(challengeHref(challenge).slice(1)));
  };

  return { isCopied, share };
}
