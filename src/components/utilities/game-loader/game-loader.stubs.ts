import type { GameLoaderProps } from './game-loader';

export const GAME_LOADER_STUB: GameLoaderProps = {
  difficulty: 'easy',
  mode: 'cpu',
  onFinish: () => undefined,
  players: [{ id: 'seat-1', kind: 'human', name: 'Player 1', tone: 'you' }],
  slug: 'tic-tac-toe',
};
