'use client';

import { useState } from 'react';

import type { GameResult } from '@/types/game';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import ScoreToBeat from '@/components/molecules/score-to-beat/score-to-beat';
import GameTemplate from '@/components/templates/game-template/game-template';
import { useT } from '@/libraries/contexts/i18n-context';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { useChallengeShare } from '@/libraries/hooks/progress/use-challenge-share';
import {
  type Challenge,
  judgeChallenge,
  readChallenge,
} from '@/libraries/utilities/progress/challenge-link';

import styles from './challenge-template.module.scss';

function ChallengeGame({ challenge }: { challenge: Challenge }) {
  const { t } = useT();
  const { isCopied, share } = useChallengeShare();
  const [bestScore, setBestScore] = useState<null | number>(null);
  const { level, score: scoreToBeat, seed, slug } = challenge;
  const hasBeatenIt = bestScore !== null && bestScore > scoreToBeat;

  const judge = (result: GameResult): GameResult => {
    const outcome = judgeChallenge(result.score ?? 0, scoreToBeat);

    return {
      headline: t(`challenge.${outcome}`),
      outcome,
      score: result.score,
      summary: t('challenge.summary', { score: result.score ?? 0, scoreToBeat }),
    };
  };

  return (
    <GameTemplate
      fixedRun={{
        back: { href: `/games/${slug}/`, label: t(`games.${slug}.title`) },
        difficulty: level,
        goal: (
          <ScoreToBeat
            hint={t('challenge.hint', { level: t(`difficulty.${level}`) })}
            label={t('challenge.toBeat')}
            score={scoreToBeat}
          />
        ),
        isCounted: false,
        isOnce: false,
        judge,
        moreActions:
          hasBeatenIt && bestScore !== null
            ? [
                {
                  icon: 'share',
                  label: isCopied ? t('daily.shared') : t('challenge.sendBack'),
                  onClick: () => share({ ...challenge, score: bestScore }),
                },
              ]
            : [],
        onFinish: ({ score = 0 }) => setBestScore((best) => Math.max(best ?? 0, score)),
        seed,
      }}
      slug={slug}
    />
  );
}

/** The run of a friend, read from the link they sent: the same course and a score to beat. */
function ChallengeTemplate() {
  const { t } = useT();
  const isInBrowser = useIsInBrowser();

  if (!isInBrowser) {
    return (
      <div className={styles.loading}>
        <Heading as="h1" size="xl">
          {t('challenge.title')}
        </Heading>

        <Text tone="muted">{t('challenge.loading')}</Text>
      </div>
    );
  }

  const challenge = readChallenge(window.location.search);

  if (!challenge) {
    return (
      <div className={styles.broken}>
        <Heading as="h1" size="xl">
          {t('challenge.brokenTitle')}
        </Heading>

        <Text tone="muted">{t('challenge.brokenBody')}</Text>

        <ButtonLink href="/#games" icon="back">
          {t('notFound.cta')}
        </ButtonLink>
      </div>
    );
  }

  return <ChallengeGame challenge={challenge} />;
}

ChallengeTemplate.displayName = 'ChallengeTemplate';

export default ChallengeTemplate;
