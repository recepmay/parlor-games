'use client';

import { useT } from '@/libraries/contexts/i18n-context';

import styles from './game-skeleton.module.scss';

function GameSkeleton() {
  const { t } = useT();

  return (
    <div className={styles.root} data-loading role="status">
      <span className={styles.dot} />

      <span className={styles.dot} />

      <span className={styles.dot} />

      <span className="visuallyHidden">{t('common.loading')}</span>
    </div>
  );
}

GameSkeleton.displayName = 'GameSkeleton';

export default GameSkeleton;
