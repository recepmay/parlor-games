import classNames from 'classnames';

import type { GameRecord } from '@/libraries/hooks/progress/use-record';

import styles from './game-stats.module.scss';

export interface GameStatsProps {
  /** What to call each number. Already translated. */
  labels: Readonly<Record<keyof GameRecord, string>>;
  record: GameRecord;
}

/** How often this person has won, lost and drawn a game, in three small tiles. */
function GameStats({ labels, record }: GameStatsProps) {
  return (
    <dl className={styles.list}>
      <div className={classNames(styles.stat, styles.won)}>
        <dt>{labels.win}</dt>

        <dd>{record.win}</dd>
      </div>

      <div className={classNames(styles.stat, styles.lost)}>
        <dt>{labels.lose}</dt>

        <dd>{record.lose}</dd>
      </div>

      <div className={classNames(styles.stat, styles.drawn)}>
        <dt>{labels.draw}</dt>

        <dd>{record.draw}</dd>
      </div>
    </dl>
  );
}

GameStats.displayName = 'GameStats';

export default GameStats;
