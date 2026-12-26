import type { CSSProperties } from 'react';

import Link from 'next/link';

import type { PlayerLevel } from '@/libraries/utilities/progress/points';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from '../scoreboard-template.module.scss';

export interface PlayerLevelCardProps {
  playerLevel: PlayerLevel;
  total: number;
}

/** The level all points together have brought, and how far the next one is. */
function PlayerLevelCard({ playerLevel, total }: PlayerLevelCardProps) {
  const { t } = useT();
  const { level, progress, remaining } = playerLevel;

  return (
    <div className={styles.level}>
      <div
        aria-hidden="true"
        className={styles.ring}
        style={{ '--progress': progress } as CSSProperties}
      >
        <span>{level}</span>
      </div>

      <div className={styles.levelText}>
        <Heading as="p" size="lg">
          {t('points.total', { count: total })}
        </Heading>

        <Text tone="muted">{t('scoreboard.levelText', { level, next: level + 1, remaining })}</Text>

        <div className={styles.levelLinks}>
          <Link href="/results/">{t('results.title')}</Link>

          <Link href="/settings/">{t('scoreboard.editProfile')}</Link>
        </div>
      </div>
    </div>
  );
}

PlayerLevelCard.displayName = 'PlayerLevelCard';

export default PlayerLevelCard;
