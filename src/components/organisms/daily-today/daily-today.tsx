'use client';

import { useEffect, useId, useState } from 'react';

import type { DailyKind } from '@/libraries/utilities/progress/daily-challenge';

import Icon from '@/components/atoms/icon/icon';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import DailyCards from '@/components/molecules/daily-cards/daily-cards';
import { getGame } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { useCurrentDay, useToday } from '@/libraries/hooks/browser/use-today';
import { useDailyResults } from '@/libraries/hooks/progress/use-daily-results';
import { useDailyShare } from '@/libraries/hooks/progress/use-daily-share';
import { startVisibleInterval } from '@/libraries/utilities/browser/visible-interval';
import { DAILY_KINDS, timeUntilTomorrow } from '@/libraries/utilities/progress/daily-challenge';

import styles from './daily-today.module.scss';

export interface DailyTodayProps {
  /** The one that is being played, beside its game. */
  current?: DailyKind;
}

const CLOCK_STEP_MILLISECONDS = 15_000;

/** A single day is not a row yet. */
const SHORTEST_STREAK_SHOWN = 2;
const EMPTY = '\u00A0';

/**
 * The three games of the day, the days in a row and, when all are done, when the next ones come.
 * The page is built before anybody knows the day, so until then the cards only hold their place.
 */
function DailyToday({ current }: DailyTodayProps) {
  const { t } = useT();
  const headingId = useId();
  const canTellTheDay = useIsInBrowser();
  const openedOn = useToday();
  const currentDay = useCurrentDay();
  // Beside a game the cards stay with the day of that game, even past midnight.
  const today = current ? openedOn : currentDay;
  const hasNewGames = canTellTheDay && today !== currentDay;
  const { challenges, results, streak } = useDailyResults(today);
  const { isCopied, share } = useDailyShare(today);
  const isAllDone = canTellTheDay && DAILY_KINDS.every((kind) => results[kind]);

  const cards = challenges.map(({ kind, slug }) => {
    const game = getGame(slug);
    const result = canTellTheDay ? results[kind] : undefined;

    return {
      category: kind === 'word' ? ('word' as const) : kind === 'puzzle' ? 'brain' : 'quick',
      href: `/daily/${kind}/`,
      icon: canTellTheDay && game ? game.icon : ('daily' as const),
      isCurrent: current === kind,
      isDone: result !== undefined,
      kind: t(`daily.kinds.${kind}`),
      status: result?.label ?? t('daily.play'),
      title: canTellTheDay ? t(`games.${slug}.title`) : EMPTY,
    } as const;
  });

  return (
    <section aria-labelledby={headingId} className={styles.root}>
      <div className={styles.head}>
        <h2 className={styles.heading} id={headingId}>
          {t('daily.heading')}
        </h2>

        {canTellTheDay && streak >= SHORTEST_STREAK_SHOWN && (
          <p className={styles.streak}>
            <Icon name="pic-flame" size={18} />

            {t('daily.streak', { count: streak })}
          </p>
        )}
      </div>

      <DailyCards cards={cards} label={t('daily.heading')} />

      <div className={styles.foot}>
        {hasNewGames ? (
          <ButtonLink href="/daily/" icon="daily" size="sm" variant="secondary">
            {t('daily.newGames')}
          </ButtonLink>
        ) : isAllDone ? (
          <>
            <NextGames />

            <Button icon="share" onClick={share} size="sm" variant="secondary">
              {isCopied ? t('daily.shared') : t('daily.share')}
            </Button>
          </>
        ) : (
          <p>{t('daily.lead')}</p>
        )}
      </div>
    </section>
  );
}

/** When there is something new to play. It says so calmly: nothing is lost at midnight. */
function NextGames() {
  const { t } = useT();
  const [time, setTime] = useState(() => timeUntilTomorrow(new Date()));

  useEffect(
    () =>
      startVisibleInterval(() => setTime(timeUntilTomorrow(new Date())), CLOCK_STEP_MILLISECONDS),
    []
  );

  return <p>{t('daily.next', { hours: time.hours, minutes: time.minutes })}</p>;
}

DailyToday.displayName = 'DailyToday';

export default DailyToday;
