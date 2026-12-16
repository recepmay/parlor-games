import type { GameProps } from './game';

/** Props every game module receives, for the module tests. */
export const GAME_PROPS_STUB: GameProps = {
  difficulty: 'easy',
  mode: 'cpu',
  onFinish: () => undefined,
};
