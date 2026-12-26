import classNames from 'classnames';
import { type ReactNode, useContext } from 'react';

import Button from '@/components/molecules/button/button';
import { type IconName } from '@/libraries/constants/icons';
import { ControlsHintContext } from '@/libraries/contexts/controls-hint-context';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from './start-gate.module.scss';

export interface StartGateProps {
  /** The play area. It is inert and dimmed until the player starts. */
  children: ReactNode;
  className?: string;
  /** The screen of an arcade game: dark in every theme, as its bright figures need it. */
  isScreen?: boolean;
  /** Wait for the player: show the start button over the play area. */
  isWaiting: boolean;
  label: string;
  onStart: () => void;
  startIcon?: IconName;
}

/** Puts the start button on the play area itself, so the player starts where they will play. */
function StartGate({
  children,
  className,
  isScreen = false,
  isWaiting,
  label,
  onStart,
  startIcon = 'play',
}: StartGateProps) {
  const hint = useContext(ControlsHintContext);

  return (
    <div
      className={classNames(styles.root, isScreen && styles.screen, className)}
      data-theme={isScreen ? 'dark' : undefined}
    >
      <div className={styles.content} inert={isWaiting}>
        {children}
      </div>

      {isWaiting && (
        <div className={styles.overlay}>
          <Button icon={startIcon} onClick={onStart} ref={focusOnMount} size="lg" variant="start">
            {label}
          </Button>

          {hint && (
            <p className={styles.hint}>
              <span className={styles.keys}>{hint.keys}</span>

              <span className={styles.touch}>{hint.touch}</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

StartGate.displayName = 'StartGate';

export default StartGate;
