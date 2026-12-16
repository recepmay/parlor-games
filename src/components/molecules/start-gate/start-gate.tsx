import type { ReactNode } from 'react';

import classNames from 'classnames';

import type { IconName } from '@/components/atoms/icon/icon';

import Button from '@/components/molecules/button/button';
import { focusOnMount } from '@/libraries/utilities/focus';

import styles from './start-gate.module.scss';

export interface StartGateProps {
  /** The play area. It is inert and dimmed until the player starts. */
  children: ReactNode;
  className?: string;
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
  isWaiting,
  label,
  onStart,
  startIcon = 'play',
}: StartGateProps) {
  return (
    <div className={classNames(styles.root, className)}>
      <div className={styles.content} inert={isWaiting}>
        {children}
      </div>
      {isWaiting && (
        <div className={styles.overlay}>
          <Button icon={startIcon} onClick={onStart} ref={focusOnMount} size="lg" variant="accent">
            {label}
          </Button>
        </div>
      )}
    </div>
  );
}

StartGate.displayName = 'StartGate';

export default StartGate;
