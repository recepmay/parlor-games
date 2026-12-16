import type { GameTileProps } from './game-tile';

export const GAME_TILE_STUB: GameTileProps = {
  categoryLabel: 'Brain',
  game: {
    category: 'brain',
    hasDifficulty: true,
    icon: 'play',
    modes: ['cpu', 'local'],
    shape: 'arch',
    slug: 'tic-tac-toe',
  },
  modeLabels: ['Versus CPU', 'Two players'],
  title: 'Tic-Tac-Toe',
};
