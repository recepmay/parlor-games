import { initialRaceState } from '@/libraries/utilities/game/race';

import type { RaceFrameProps } from './race-frame';

export const RACE_FRAME_STUB: RaceFrameProps = {
  children: 'Question',
  onFinish: () => undefined,
  race: {
    ...initialRaceState,
    isLastRound: false,
    next: () => undefined,
    roundMs: 8000,
    rounds: 5,
    submit: () => undefined,
  },
};
