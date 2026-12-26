'use client';

import classNames from 'classnames';
import { useId, useMemo, useState } from 'react';

import IconButton from '@/components/atoms/icon-button/icon-button';
import DailyCards from '@/components/molecules/daily-cards/daily-cards';
import { getGame } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { useCurrentDay } from '@/libraries/hooks/browser/use-today';
import {
  DAILY_ARCHIVE_KEY,
  daysOfMonth,
  FIRST_ARCHIVE_DAY,
  isArchiveDay,
  monthOf,
  parseDailyArchive,
  shiftMonth,
} from '@/libraries/utilities/progress/daily-archive';
import {
  challengeFor,
  DAILY_DONE_KEY,
  DAILY_KINDS,
  DAILY_SCORES_KEY,
  parseDailyDone,
  parseDailyScores,
  shiftDay,
} from '@/libraries/utilities/progress/daily-challenge';
import { formatDay, formatMonth, formatWeekdays } from '@/libraries/utilities/text/dates';

import styles from './daily-calendar.module.scss';

interface CalendarProps {
  /** The heading above the calendar, which names it. */
  headingId: string;
}

function Calendar({ headingId }: CalendarProps) {
  const { t } = useT();
  const today = useCurrentDay();
  const finishedOn = useFinishedDays();
  const [chosenDay, setChosenDay] = useState(() => shiftDay(today, -1));
  const [month, setMonth] = useState(() => monthOf(chosenDay));
  const { dayKeys, emptyPlaces } = daysOfMonth(month);
  const finished = finishedOn(chosenDay);

  const cards = DAILY_KINDS.map((kind) => {
    const { slug } = challengeFor(chosenDay, kind);
    const result = finished[kind];

    return {
      category: kind === 'word' ? ('word' as const) : kind === 'puzzle' ? 'brain' : 'quick',
      href: `/daily/${kind}/?day=${chosenDay}`,
      icon: getGame(slug)?.icon ?? ('daily' as const),
      isCurrent: false,
      isDone: result !== undefined,
      kind: t(`daily.kinds.${kind}`),
      status: result?.label ?? t('daily.play'),
      title: t(`games.${slug}.title`),
    } as const;
  });

  return (
    <div className={styles.columns}>
      <div className={styles.calendar}>
        <div className={styles.monthRow}>
          <IconButton
            icon="back"
            isDisabled={month <= monthOf(FIRST_ARCHIVE_DAY)}
            label={t('daily.earlierMonth')}
            onPress={() => setMonth(shiftMonth(month, -1))}
          />

          <p aria-live="polite" className={styles.month}>
            {formatMonth(month)}
          </p>

          <IconButton
            icon="next"
            isDisabled={month >= monthOf(today)}
            label={t('daily.laterMonth')}
            onPress={() => setMonth(shiftMonth(month, 1))}
          />
        </div>

        <div aria-labelledby={headingId} className={styles.days} role="group">
          {formatWeekdays().map((weekday, index) => (
            <span aria-hidden="true" className={styles.weekday} key={index}>
              {weekday}
            </span>
          ))}

          {dayKeys.map((dayKey, index) => {
            const doneCount = Object.keys(finishedOn(dayKey)).length;

            return (
              <button
                aria-label={t('daily.archiveDay', {
                  count: doneCount,
                  date: formatDay(dayKey),
                  total: DAILY_KINDS.length,
                })}
                aria-pressed={dayKey === chosenDay}
                className={classNames(
                  styles.day,
                  doneCount > 0 && styles.started,
                  doneCount === DAILY_KINDS.length && styles.full,
                  dayKey === chosenDay && styles.chosen
                )}
                disabled={!isArchiveDay(dayKey, today)}
                key={dayKey}
                onClick={() => setChosenDay(dayKey)}
                style={index === 0 ? { gridColumnStart: emptyPlaces + 1 } : undefined}
                type="button"
              >
                {index + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.chosenDay}>
        <h3 aria-live="polite" className={styles.date}>
          {formatDay(chosenDay)}
        </h3>

        <DailyCards cards={cards} label={formatDay(chosenDay)} />
      </div>
    </div>
  );
}

/** The daily games of earlier days, to be played after all. */
function DailyCalendar() {
  const { t } = useT();
  const headingId = useId();
  // The page is built before anybody knows the day.
  const canReadDay = useIsInBrowser();

  return (
    <section aria-labelledby={headingId} className={styles.root}>
      <div className={styles.head}>
        <h2 className={styles.heading} id={headingId}>
          {t('daily.archiveHeading')}
        </h2>

        <p className={styles.lead}>{t('daily.archiveLead')}</p>
      </div>

      {canReadDay ? <Calendar headingId={headingId} /> : <div className={styles.space} />}
    </section>
  );
}

/** Everything that was finished on or for a day, by day. */
function useFinishedDays() {
  const doneText = useStoredText(DAILY_DONE_KEY);
  const scoresText = useStoredText(DAILY_SCORES_KEY);
  const archiveText = useStoredText(DAILY_ARCHIVE_KEY);

  return useMemo(() => {
    const doneDays = parseDailyDone(doneText);
    const scores = parseDailyScores(scoresText);
    const archive = parseDailyArchive(archiveText);

    return (dayKey: string) => {
      const score = scores[dayKey];

      return {
        ...archive[dayKey],
        ...doneDays[dayKey],
        ...(score !== undefined && { score: { label: String(score), won: true } }),
      };
    };
  }, [archiveText, doneText, scoresText]);
}

DailyCalendar.displayName = 'DailyCalendar';

export default DailyCalendar;
