'use client';

import classNames from 'classnames';

import Icon from '@/components/atoms/icon/icon';

import styles from './outcome-banner.module.scss';

export interface OutcomeBannerProps {
  subtitle?: string;
  title: string;
  /** `win` rises in green with a crown; `lose` sinks in red with a sad face. */
  tone: 'lose' | 'win';
}

/**
 * A card that unrolls downwards from the round-info panel when a match ends. On wide screens it stays in the empty space under the panel until the next game; on narrow screens it overlaps the game, so it fades away after a couple of seconds (see `--banner-total` in the CSS).
 * It hangs from the bottom edge of the panel (the positioned wrapper), takes no layout space and never
 * intercepts input. Purely visual: the ResultPanel below carries the same news as live text,
 * so this is hidden from assistive tech.
 */
function OutcomeBanner({ subtitle, title, tone }: OutcomeBannerProps) {
  return (
    <div
      aria-hidden="true"
      className={classNames(styles.root, tone === 'win' ? styles.win : styles.lose)}
    >
      <div className={styles.content}>
        <div className={styles.badge}>
          <Icon
            className={styles.icon}
            name={tone === 'win' ? 'crown' : 'sad'}
            size={24}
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

OutcomeBanner.displayName = 'OutcomeBanner';

export default OutcomeBanner;
