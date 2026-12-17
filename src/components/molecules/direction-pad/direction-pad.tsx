'use client';

import { useEffect, useRef } from 'react';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './direction-pad.module.scss';

export interface DirectionPadProps {
  disabled?: boolean;
  /** Names the pad for screen readers, e.g. "Move". */
  label: string;
  /** Called once on press, then again at a steady rate while the button stays held. */
  onStep: (direction: PadDirection) => void;
}

export type PadDirection = 'east' | 'north' | 'south' | 'west';

const HOLD_REPEAT_MILLISECONDS = 140;

const BUTTONS: readonly { direction: PadDirection; icon: 'back' | 'down' | 'next' | 'up' }[] = [
  { direction: 'north', icon: 'up' },
  { direction: 'west', icon: 'back' },
  { direction: 'south', icon: 'down' },
  { direction: 'east', icon: 'next' },
];

/** Four arrow buttons for touch play. Holding a button repeats the step. */
function DirectionPad({ disabled = false, label, onStep }: DirectionPadProps) {
  const { t } = useT();
  const holdTimer = useRef<null | ReturnType<typeof setInterval>>(null);
  const names: Record<PadDirection, string> = {
    east: t('play.directionPad.east'),
    north: t('play.directionPad.north'),
    south: t('play.directionPad.south'),
    west: t('play.directionPad.west'),
  };

  const stopHolding = () => {
    if (holdTimer.current) clearInterval(holdTimer.current);
    holdTimer.current = null;
  };
  // Never leave a timer running after the pad has gone.
  useEffect(() => stopHolding, []);
  useEffect(() => {
    if (disabled) stopHolding();
  }, [disabled]);

  const startHolding = (direction: PadDirection) => {
    stopHolding();
    onStep(direction);
    holdTimer.current = setInterval(() => onStep(direction), HOLD_REPEAT_MILLISECONDS);
  };

  return (
    <div aria-label={label} className={styles.pad} role="group">
      {BUTTONS.map((entry) => (
        <Button
          aria-label={names[entry.direction]}
          className={styles[entry.direction]}
          disabled={disabled}
          icon={entry.icon}
          key={entry.direction}
          // A keyboard or screen reader press has no pointer, so it is a single step.
          onClick={(event) => {
            if (event.detail === 0) onStep(entry.direction);
          }}
          onPointerCancel={stopHolding}
          onPointerDown={() => startHolding(entry.direction)}
          onPointerLeave={stopHolding}
          onPointerUp={stopHolding}
          variant="secondary"
        >
          {names[entry.direction]}
        </Button>
      ))}
    </div>
  );
}

DirectionPad.displayName = 'DirectionPad';

export default DirectionPad;
