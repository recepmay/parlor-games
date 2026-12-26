import classNames from 'classnames';

import Icon from '@/components/atoms/icon/icon';
import { MAX_STARS } from '@/libraries/utilities/progress/stars';

import styles from './star-row.module.scss';

export interface StarRowProps {
  className?: string;
  count: number;
  /** Stars from this one on were just won and pop in. */
  earlierCount?: number;
  /** Says the number in words, for example "2 of 3 stars". */
  label: string;
  size?: number;
}

/** How far somebody got in a game: one, two or three stars, with the missing ones as outlines. */
function StarRow({ className, count, earlierCount = count, label, size = 16 }: StarRowProps) {
  return (
    <span aria-label={label} className={classNames(styles.root, className)} role="img">
      {Array.from({ length: MAX_STARS }, (_, position) => (
        <Icon
          className={classNames(
            styles.star,
            position < count && styles.filled,
            position < count && position >= earlierCount && styles.fresh
          )}
          key={position}
          name="pic-star"
          size={size}
        />
      ))}
    </span>
  );
}

StarRow.displayName = 'StarRow';

export default StarRow;
