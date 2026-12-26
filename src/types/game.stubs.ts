import type { GameProps } from './game';

/** Props every game module receives, for the module tests. */
export const GAME_PROPS_STUB: GameProps = {
  difficulty: 'easy',
  mode: 'cpu',
  onFinish: () => undefined,
  players: [
    { id: 'seat-1', kind: 'human', name: 'Player 1', tone: 'you' },
    { id: 'seat-cpu', kind: 'cpu', name: 'CPU', tone: 'cpu' },
  ],
};

/** The same for two people on one device. */
export const LOCAL_GAME_PROPS_STUB: GameProps = {
  ...GAME_PROPS_STUB,
  mode: 'local',
  players: [
    { id: 'seat-1', kind: 'human', name: 'Player 1', tone: 'you' },
    { id: 'seat-2', kind: 'human', name: 'Player 2', tone: 'cpu' },
  ],
};
