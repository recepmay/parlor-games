'use client';

import { addressOf } from '@/libraries/constants/site-address';
import { useT } from '@/libraries/contexts/i18n-context';
import { useShareText } from '@/libraries/hooks/browser/use-share-text';

import { useDailyResults } from './use-daily-results';

/**
 * Shares everything finished today in one text, in the style people know from daily word games:
 * numbers and coloured squares that show how it went, and nothing that spoils it for a friend.
 */
export function useDailyShare(dayKey: string) {
  const { t } = useT();
  const { challenges, results } = useDailyResults(dayKey);
  const { isCopied, share: shareText } = useShareText();

  const share = () => {
    const parts = challenges.flatMap(({ kind, slug }) => {
      const result = results[kind];
      if (!result) return [];
      const line = `${t(`games.${slug}.title`)} ${result.label}`;

      return result.share ? [line, result.share] : [line];
    });

    const heading = t('daily.shareHeading', { number: challenges[0]?.number ?? 1 });
    void shareText([heading, ...parts].join('\n'), addressOf('daily/'));
  };

  return { isCopied, share };
}
