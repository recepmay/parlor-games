import classNames from 'classnames';

import type { Standing } from '@/types/players';

import styles from './standings-list.module.scss';

export interface StandingsListProps {
  /** Names the list for assistive technology, for example "Final ranking". */
  label: string;
  standings: readonly Standing[];
}

/** A ranking, best first. Equal scores share a rank, and everyone in first place is marked. */
function StandingsList({ label, standings }: StandingsListProps) {
  return (
    <ol aria-label={label} className={styles.list}>
      {standings.map((standing) => (
        <li
          className={classNames(styles.row, standing.rank === 1 && styles.first)}
          data-tone={standing.tone}
          key={standing.seatId}
        >
          <span className={styles.rank}>{standing.rank}</span>

          <span className={styles.name}>{standing.name}</span>

          <span className={styles.score}>{standing.display}</span>
        </li>
      ))}
    </ol>
  );
}

StandingsList.displayName = 'StandingsList';

export default StandingsList;
