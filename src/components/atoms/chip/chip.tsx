import type { ButtonHTMLAttributes, ReactNode } from 'react';

import classNames from 'classnames';

import styles from './chip.module.scss';

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode;
  selected?: boolean;
  /** CSS colour (usually a var(--cat-*)) shown as a dot before the label. */
  swatch?: string;
}

/** A toggle button used for filters and option pickers. */
function Chip({
  children,
  className,
  selected = false,
  swatch,
  type = 'button',
  ...rest
}: ChipProps) {
  return (
    <button
      aria-pressed={selected}
      className={classNames(styles.root, selected && styles.selected, className)}
      type={type}
      {...rest}
    >
      {swatch && (
        <span aria-hidden="true" className={styles.swatch} style={{ background: swatch }} />
      )}

      {children}
    </button>
  );
}

Chip.displayName = 'Chip';

export default Chip;
