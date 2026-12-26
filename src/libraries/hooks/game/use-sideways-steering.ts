import { useRef } from 'react';

import { useWindowKey } from '@/libraries/hooks/browser/use-window-key';

/** -1 is left, 1 is right and 0 is standing still. */
export type SidewaysDirection = -1 | 0 | 1;

const DIRECTION_BY_KEY: Record<string, SidewaysDirection> = {
  a: -1,
  A: -1,
  ArrowLeft: -1,
  ArrowRight: 1,
  d: 1,
  D: 1,
};

/**
 * The way the player is steering with the keyboard (A and D, or the arrow keys) while a run is on.
 * `direction` is a ref, so a game loop can read it every frame without the screen drawing again.
 * `hold` sets it from a touch control: 0 when the finger lifts.
 */
export function useSidewaysSteering(enabled: boolean) {
  const direction = useRef<SidewaysDirection>(0);

  useWindowKey(
    'keydown',
    (event) => {
      const sideways = DIRECTION_BY_KEY[event.key];
      if (sideways === undefined) return;
      event.preventDefault();
      direction.current = sideways;
    },
    { enabled }
  );
  useWindowKey(
    'keyup',
    (event) => {
      const sideways = DIRECTION_BY_KEY[event.key];
      if (sideways !== undefined && sideways === direction.current) direction.current = 0;
    },
    { enabled }
  );

  const hold = (value: SidewaysDirection) => {
    direction.current = value;
  };

  return { direction, hold };
}
