'use client';

import Link from 'next/link';
import { useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import AccountInvite from '@/components/molecules/account-invite/account-invite';
import ActivityCalendar from '@/components/molecules/activity-calendar/activity-calendar';
import ButtonLink from '@/components/molecules/button-link/button-link';
import { useT } from '@/libraries/contexts/i18n-context';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { useStoredChanges, useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { useDailyResults } from '@/libraries/hooks/progress/use-daily-results';
import {
  ACTIVITY_KEY,
  parseActivity,
  recentWeeks,
  sumOfDays,
  winRowOf,
} from '@/libraries/utilities/progress/activity';
import { dayKeyOf } from '@/libraries/utilities/progress/daily-challenge';
import {
  type PlayedGame,
  readPlayedGames,
  readStarCount,
} from '@/libraries/utilities/progress/play-data';
import { STAR_TOTAL } from '@/libraries/utilities/progress/stars';
import { formatShortDay } from '@/libraries/utilities/text/dates';

import styles from './results-template.module.scss';

const CALENDAR_WEEKS = 12;
const SHOWN_LATEST_GAMES = 5;

/** When the games were played, this week next to the last one, and the games finished last. */
function ActivitySection({ today }: { today: string }) {
  const { t } = useT();
  const activity = parseActivity(useStoredText(ACTIVITY_KEY));
  const weeks = recentWeeks(today, CALENDAR_WEEKS);
  const playedOn = (dayKey: string) => activity.days[dayKey]?.played ?? 0;
  const thisWeek = sumOfDays(activity, weeks.at(-1) ?? []);
  const lastWeek = sumOfDays(activity, weeks.at(-2) ?? []);
  // Results from before the calendar existed do not say when they were.
  if (activity.latest.length === 0) return null;

  return (
    <section aria-labelledby="activity-heading" className={styles.section}>
      <Heading as="h2" id="activity-heading" size="lg">
        {t('results.activityTitle')}
      </Heading>

      <Text tone="muted">
        {[
          t('results.thisWeek', { count: thisWeek.played, won: thisWeek.won }),
          t('results.lastWeek', { count: lastWeek.played, won: lastWeek.won }),
        ].join(' ')}
      </Text>

      <div className={styles.activity}>
        <ActivityCalendar
          countOf={playedOn}
          label={t('results.calendarLabel', {
            count: weeks.flat().filter((dayKey) => playedOn(dayKey) > 0).length,
            weeks: CALENDAR_WEEKS,
          })}
          titleOf={(dayKey) =>
            t('results.calendarDay', { count: playedOn(dayKey), date: formatShortDay(dayKey) })
          }
          weeks={weeks}
        />

        <div className={styles.latestGames}>
          <h3 className={styles.latestHeading}>{t('results.latestTitle')}</h3>

          <ol className={styles.latest}>
            {activity.latest
              .slice(0, SHOWN_LATEST_GAMES)
              .map(({ dayKey, outcome, slug }, index) => (
                <li key={index}>
                  <Link href={`/games/${slug}`}>{t(`games.${slug}.title`)}</Link>

                  <span>{t(`results.outcomes.${outcome}`)}</span>

                  <time dateTime={dayKey}>
                    {dayKey === today ? t('results.today') : formatShortDay(dayKey)}
                  </time>
                </li>
              ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Results() {
  const { t } = useT();
  // Read again when results arrive, from the account or from another tab.
  useStoredChanges();
  const entries = readPlayedGames();
  const [today] = useState(() => dayKeyOf(new Date()));
  const { streak } = useDailyResults(today);

  const played = entries.reduce((sum, entry) => sum + entry.played, 0);
  const won = entries.reduce((sum, entry) => sum + entry.record.win, 0);

  const numbers = [
    { label: t('results.played'), value: played },
    { label: t('results.wonShare', { percent: Math.round((won / played) * 100) }), value: won },
    {
      label: t('results.stars'),
      value: t('results.ofTotal', { count: readStarCount(), total: STAR_TOTAL }),
    },
    { label: t('results.streak'), value: streak },
  ];

  return (
    <>
      {entries.length === 0 ? (
        <div className={styles.summary}>
          <Text tone="muted">{t('results.empty')}</Text>

          <div className={styles.actions}>
            <ButtonLink href="/#games">{t('results.emptyAction')}</ButtonLink>
          </div>
        </div>
      ) : (
        <>
          <div className={styles.summary}>
            <dl className={styles.numbers}>
              {numbers.map(({ label, value }) => (
                <div className={styles.number} key={label}>
                  <dt>{label}</dt>

                  <dd>{value}</dd>
                </div>
              ))}
            </dl>

            <Text size="sm" tone="muted">
              {t('results.starsExplained')}
            </Text>

            <AccountInvite />
          </div>

          <ActivitySection today={today} />

          <ResultsTable entries={entries} />
        </>
      )}

      <Link className={styles.toSettings} href="/settings/">
        {t('results.toSettings')}
      </Link>
    </>
  );
}

function ResultsTable({ entries }: { entries: readonly PlayedGame[] }) {
  const { t } = useT();
  const activity = parseActivity(useStoredText(ACTIVITY_KEY));

  return (
    <section aria-labelledby="games-heading" className={styles.section}>
      <Heading as="h2" id="games-heading" size="lg">
        {t('results.tableTitle')}
      </Heading>

      <table className={styles.table}>
        <caption className="visuallyHidden">{t('results.tableCaption')}</caption>

        <thead>
          <tr>
            <th scope="col">{t('results.columnGame')}</th>

            <th scope="col">{t('results.columnPlayed')}</th>

            <th scope="col">{t('results.columnWon')}</th>

            <th scope="col">{t('results.columnLost')}</th>

            <th className={styles.wideOnly} scope="col">
              {t('results.columnDrawn')}
            </th>

            <th scope="col">{t('results.columnWinRow')}</th>
          </tr>
        </thead>

        <tbody>
          {entries.map(({ game, played, record }) => (
            <tr key={game.slug}>
              <th scope="row">
                <Link href={`/games/${game.slug}`}>{t(`games.${game.slug}.title`)}</Link>
              </th>

              <td>{played}</td>

              <td>{record.win}</td>

              <td>{record.lose}</td>

              <td className={styles.wideOnly}>{record.draw}</td>

              <td>{winRowOf(activity, game.slug).best}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Everything that was played on this device. */
function ResultsTemplate() {
  const { t } = useT();
  const canReadResults = useIsInBrowser();

  return (
    <div className={styles.root}>
      <Heading as="h1" size="xl">
        {t('results.title')}
      </Heading>

      {canReadResults && <Results />}
    </div>
  );
}

ResultsTemplate.displayName = 'ResultsTemplate';

export default ResultsTemplate;
