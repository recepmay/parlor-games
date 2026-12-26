import type { CSSProperties } from 'react';

import styles from './progress-bar.module.scss';

export interface ProgressBarProps {
  /** CSS colour of the filled part, usually a `var(--cat-*)`. */
  color?: string;
  /** From 0 to 1. */
  value: number;
}

/** A thin bar. Only a picture of a number that stands beside it as text, so it is hidden from screen readers. */
function ProgressBar({ color = 'var(--color-text)', value }: ProgressBarProps) {
  const share = Math.min(Math.max(value, 0), 1);

  return (
    <span
      aria-hidden="true"
      className={styles.track}
      style={{ '--color': color, '--share': share } as CSSProperties}
    >
      <span className={styles.fill} />
    </span>
  );
}

ProgressBar.displayName = 'ProgressBar';

export default ProgressBar;
