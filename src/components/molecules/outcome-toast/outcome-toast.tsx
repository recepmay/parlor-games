'use client';

import classNames from 'classnames';

import Icon from '@/components/atoms/icon/icon';

import styles from './outcome-toast.module.scss';

export interface OutcomeToastProps {
  subtitle?: string;
  title: string;
  /** `win` pops in green with a crown; `lose` drops in red with a sad face. */
  tone: 'lose' | 'win';
}

/**
 * A playful message that pops in at the top of the screen when a match ends and leaves again by itself
 * after `--toast-total` (see the CSS). It floats above the page, takes no layout space and never
 * intercepts input. Purely visual: the ResultPanel carries the same news as live text, so this is
 * hidden from assistive tech.
 */
function OutcomeToast({ subtitle, title, tone }: OutcomeToastProps) {
  return (
    <div
      aria-hidden="true"
      className={classNames(styles.root, tone === 'win' ? styles.win : styles.lose)}
    >
      <div className={styles.card}>
        <div className={styles.badge}>
          <Icon
            className={styles.icon}
            name={tone === 'win' ? 'crown' : 'sad'}
            size={28}
            strokeWidth={2.25}
          />
        </div>

        <div className={styles.text}>
          <p className={styles.title}>{title}</p>

          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}

OutcomeToast.displayName = 'OutcomeToast';

export default OutcomeToast;
