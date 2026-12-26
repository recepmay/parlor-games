import classNames from 'classnames';
import { type ReactNode, useContext } from 'react';
import { createPortal } from 'react-dom';

import { StatusPanelContext } from '@/libraries/contexts/status-panel-context';

import styles from './status-line.module.scss';

export interface StatusLineProps {
  children: ReactNode;
  /** Keep the line's height reserved when empty to avoid layout jumps. */
  className?: string;
  tone?: 'cpu' | 'danger' | 'neutral' | 'success' | 'you';
}

/** A polite live region announcing what just happened. */
function StatusLine({ children, className, tone = 'neutral' }: StatusLineProps) {
  const panel = useContext(StatusPanelContext);

  const line = (
    <p
      aria-live="polite"
      className={classNames(styles.root, styles[tone], className)}
      role="status"
    >
      {children}
    </p>
  );

  return panel ? createPortal(line, panel) : line;
}

StatusLine.displayName = 'StatusLine';

export default StatusLine;
