import type { ButtonHTMLAttributes, ReactNode } from 'react';

import classNames from 'classnames';

import styles from './keycap.module.scss';

export interface KeycapProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode;
  state?: KeyState;
  wide?: boolean;
}

export type KeyState = 'absent' | 'correct' | 'idle' | 'present';

/** One key of an on-screen keyboard. */
function Keycap({
  children,
  className,
  state = 'idle',
  type = 'button',
  wide,
  ...rest
}: KeycapProps) {
  return (
    <button
      className={classNames(styles.root, styles[state], wide && styles.wide, className)}
      type={type}
      {...rest}
    >
      {children}
    </button>
  );
}

Keycap.displayName = 'Keycap';

export default Keycap;
