import type { ReactNode } from 'react';

import classNames from 'classnames';

import type { Category } from '@/libraries/constants/games';

import styles from './badge.module.scss';

export interface BadgeProps {
  /** Colours the badge with a game category's palette. Omit for a neutral badge. */
  category?: Category;
  children: ReactNode;
  className?: string;
  tone?: 'danger' | 'info' | 'neutral' | 'success';
}

function Badge({ category, children, className, tone = 'neutral' }: BadgeProps) {
  return (
    <span
      className={classNames(styles.root, category ? styles[category] : styles[tone], className)}
    >
      {children}
    </span>
  );
}

Badge.displayName = 'Badge';

export default Badge;
