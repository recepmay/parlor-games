'use client';

import Text from '@/components/atoms/text/text';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './daily-panel.module.scss';

export interface DailyPanelProps {
  /** The best score of today, when it has been played. */
  best: number | undefined;
  /** Which daily game it is, counted from the first. */
  number: number;
  /** How many days in a row were played. */
  streak: number;
}

/** Beside the daily game: what it is, the best score so far and the days in a row. */
function DailyPanel({ best, number, streak }: DailyPanelProps) {
  const { t } = useT();

  return (
    <section aria-labelledby="daily-heading" className={styles.root}>
      <h2 className={styles.heading} id="daily-heading">
        {t('daily.heading', { number })}
      </h2>
      <Text size="sm" tone="muted">
        {t('daily.lead')}
      </Text>
      <dl className={styles.numbers}>
        <div className={styles.number}>
          <dt>{t('daily.best')}</dt>
          <dd>{best ?? t('daily.notPlayed')}</dd>
        </div>
        <div className={styles.number}>
          <dt>{t('daily.streak')}</dt>
          <dd>{streak}</dd>
        </div>
      </dl>
    </section>
  );
}

DailyPanel.displayName = 'DailyPanel';

export default DailyPanel;
