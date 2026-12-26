import Link from 'next/link';

import ProgressBar from '@/components/atoms/progress-bar/progress-bar';

import styles from './points-list.module.scss';

export interface PointsListEntry {
  /** CSS colour of the bar, usually a `var(--cat-*)`. */
  color: string;
  /** Makes the name a link. */
  href?: string;
  id: string;
  name: string;
  points: number;
}

export interface PointsListProps {
  entries: readonly PointsListEntry[];
}

/** Names with their points. The bars compare them with the highest one. */
function PointsList({ entries }: PointsListProps) {
  const highest = Math.max(1, ...entries.map(({ points }) => points));

  return (
    <ul className={styles.root}>
      {entries.map(({ color, href, id, name, points }) => (
        <li className={styles.entry} key={id}>
          <span className={styles.name}>{href ? <Link href={href}>{name}</Link> : name}</span>

          <span className={styles.points}>{points}</span>

          <ProgressBar color={color} value={points / highest} />
        </li>
      ))}
    </ul>
  );
}

PointsList.displayName = 'PointsList';

export default PointsList;
