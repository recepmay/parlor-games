'use client';

import type { TableScore as Score } from '@/libraries/utilities/progress/table-score';

import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { matchCountOf } from '@/libraries/utilities/progress/table-score';

import styles from './table-score.module.scss';

export interface TableScoreProps {
  onClear: () => void;
  score: Score;
}

/** Who has won how often today, of the people who share this device. */
function TableScore({ onClear, score }: TableScoreProps) {
  const { t } = useT();

  if (matchCountOf(score) === 0) {
    return (
      <Text size="sm" tone="muted">
        {t('tableScore.empty')}
      </Text>
    );
  }

  return (
    <div className={styles.root}>
      <dl className={styles.list}>
        {score.names.map((name, position) => (
          <div className={styles.row} key={`${position}:${name}`}>
            <dt>{name}</dt>

            <dd>{score.wins[position]}</dd>
          </div>
        ))}

        {score.draws > 0 && (
          <div className={styles.row}>
            <dt>{t('game.statDrawn')}</dt>

            <dd>{score.draws}</dd>
          </div>
        )}
      </dl>

      <Button onClick={onClear} size="sm" variant="ghost">
        {t('tableScore.clear')}
      </Button>
    </div>
  );
}

TableScore.displayName = 'TableScore';

export default TableScore;
