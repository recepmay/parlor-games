import type { ButtonHTMLAttributes, ReactNode } from 'react';

import classNames from 'classnames';

import styles from './option-button.module.scss';

export interface OptionButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  children: ReactNode;
  /** Secondary line, e.g. the value revealed after answering. */
  detail?: ReactNode;
  state?: OptionState;
}

export type OptionState = 'correct' | 'dim' | 'idle' | 'selected' | 'wrong';

/** A large answer choice for quiz-style games. */
function OptionButton({
  children,
  className,
  detail,
  state = 'idle',
  type = 'button',
  ...rest
}: OptionButtonProps) {
  return (
    <button className={classNames(styles.root, styles[state], className)} type={type} {...rest}>
      <span className={styles.label}>{children}</span>

      {detail !== undefined && <span className={styles.detail}>{detail}</span>}
    </button>
  );
}

OptionButton.displayName = 'OptionButton';

export default OptionButton;
