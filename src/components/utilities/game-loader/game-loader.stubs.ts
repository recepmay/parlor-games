import type { GameLoaderProps } from './game-loader';

export const GAME_LOADER_STUB: GameLoaderProps = {
  difficulty: 'easy',
  mode: 'cpu',
  onFinish: () => undefined,
  slug: 'tic-tac-toe',
};
