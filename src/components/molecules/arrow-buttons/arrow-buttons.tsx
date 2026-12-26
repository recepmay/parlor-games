'use client';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';

import styles from './arrow-buttons.module.scss';

export interface ArrowButtonsProps {
  disabled?: boolean;
  /** Wording that suits the game better than the default arrow names, for example "Forward". */
  labels?: Partial<Record<ArrowDirection, string>>;
  /** Called once for each press. */
  onPress: (direction: ArrowDirection) => void;
}

export type ArrowDirection = 'down' | 'left' | 'right' | 'up';

const BUTTONS = [
  { direction: 'up', icon: 'up', labelKey: 'play.directionPad.north' },
  { direction: 'left', icon: 'back', labelKey: 'play.directionPad.west' },
  { direction: 'down', icon: 'down', labelKey: 'play.directionPad.south' },
  { direction: 'right', icon: 'next', labelKey: 'play.directionPad.east' },
] as const;

/** A row of four arrow buttons for touch play, one press for one step. */
function ArrowButtons({ disabled = false, labels, onPress }: ArrowButtonsProps) {
  const { t } = useT();

  return (
    <div className={styles.root}>
      {BUTTONS.map((entry) => (
        <Button
          className={styles[entry.direction]}
          disabled={disabled}
          icon={entry.icon}
          key={entry.direction}
          onClick={() => onPress(entry.direction)}
          size="sm"
          variant="secondary"
        >
          {labels?.[entry.direction] ?? t(entry.labelKey)}
        </Button>
      ))}
    </div>
  );
}

ArrowButtons.displayName = 'ArrowButtons';

export default ArrowButtons;
