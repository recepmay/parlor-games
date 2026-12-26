import type { CSSProperties } from 'react';

import classNames from 'classnames';

import styles from './timer-bar.module.scss';

export interface TimerBarProps {
  durationMs: number;
  label: string;
  /** Changing this value restarts the countdown. */
  runKey: number | string;
  running: boolean;
}

/** A shrinking bar driven by a CSS animation, so it costs no re-renders. */
function TimerBar({ durationMs, label, runKey, running }: TimerBarProps) {
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      className={styles.track}
      role="progressbar"
    >
      <div
        className={classNames(styles.fill, !running && styles.paused)}
        key={runKey}
        style={{ '--timer-duration': `${durationMs}ms` } as CSSProperties}
      />
    </div>
  );
}

TimerBar.displayName = 'TimerBar';

export default TimerBar;
