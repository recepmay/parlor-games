'use client';

import type { ReactNode } from 'react';

import type { SidewaysDirection } from '@/libraries/hooks/game/use-sideways-steering';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';

export interface SteeringButtonsProps {
  /** An action that sits between the two steering buttons, such as Fire. */
  children?: ReactNode;
  /** Called with -1 or 1 while a button is held, and with 0 as soon as it is let go. */
  onHold: (direction: SidewaysDirection) => void;
}

/** Left and right buttons for touch play: the ship, basket or hero moves for as long as one is held. */
function SteeringButtons({ children, onHold }: SteeringButtonsProps) {
  const { t } = useT();
  const release = () => onHold(0);

  return (
    <>
      <Button
        icon="back"
        onPointerCancel={release}
        onPointerDown={() => onHold(-1)}
        onPointerLeave={release}
        onPointerUp={release}
        size="sm"
        variant="secondary"
      >
        {t('play.directionPad.west')}
      </Button>

      {children}

      <Button
        icon="next"
        iconAfter
        onPointerCancel={release}
        onPointerDown={() => onHold(1)}
        onPointerLeave={release}
        onPointerUp={release}
        size="sm"
        variant="secondary"
      >
        {t('play.directionPad.east')}
      </Button>
    </>
  );
}

SteeringButtons.displayName = 'SteeringButtons';

export default SteeringButtons;
