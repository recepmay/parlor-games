'use client';

import { useState, useSyncExternalStore } from 'react';

import type { GameResult } from '@/types/game';

import Text from '@/components/atoms/text/text';
import DailyPanel from '@/components/organisms/daily-panel/daily-panel';
import GameTemplate from '@/components/templates/game-template/game-template';
import { useT } from '@/libraries/contexts/i18n-context';
import { useDailyScores } from '@/libraries/hooks/use-daily-scores';
import { useShareText } from '@/libraries/hooks/use-share-text';
import { challengeFor, dayKeyOf } from '@/libraries/utilities/daily-challenge';

// The page is built once and opened on any day, so which day it is can only be known in the browser.
const subscribeToNothing = () => () => undefined;
const isInBrowser = () => true;
const isBeingBuilt = () => false;

function DailyGame() {
  const { t } = useT();
  // Kept from when the page was opened: midnight must not swap the game somebody is playing.
  const [dayKey] = useState(() => dayKeyOf(new Date()));
  const { number, seed, slug } = challengeFor(dayKey);
  const { best, saveScore, streak } = useDailyScores(dayKey);
  const { isCopied, share } = useShareText();

  return (
    <GameTemplate
      daily={{
        onFinish: (result: GameResult) => saveScore(result.score ?? 0),
        onShare: () =>
          void share(
            t('daily.shareText', { game: t(`games.${slug}.title`), number, score: best ?? 0 }),
            `${window.location.origin}${window.location.pathname}`
          ),
        panel: <DailyPanel best={best} number={number} streak={streak} />,
        seed,
        shareLabel: isCopied ? t('daily.shared') : t('daily.share'),
      }}
      slug={slug}
    />
  );
}

/** The daily game page: one game a day, on the same course for everybody. */
function DailyTemplate() {
  const { t } = useT();
  const canTellTheDay = useSyncExternalStore(subscribeToNothing, isInBrowser, isBeingBuilt);
  if (!canTellTheDay) {
    return (
      <Text size="lg" tone="muted">
        {t('daily.loading')}
      </Text>
    );
  }
  return <DailyGame />;
}

DailyTemplate.displayName = 'DailyTemplate';

export default DailyTemplate;
