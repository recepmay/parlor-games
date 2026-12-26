import { type GameMeta, getGame } from '@/libraries/constants/games';

import type { GameSettingsProps } from './game-settings';

const noop = () => undefined;

export const GAME_SETTINGS_STUB: GameSettingsProps = {
  difficulty: 'medium',
  game: getGame('tic-tac-toe') as GameMeta,
  mode: 'cpu',
  names: [],
  onDifficultyChange: noop,
  onModeChange: noop,
  onNameChange: noop,
  onPartySizeChange: noop,
  onRestart: noop,
  record: { draw: 1, lose: 2, win: 3 },
  roster: [
    { id: 'seat-1', kind: 'human', name: 'Player 1', tone: 'you' },
    { id: 'seat-cpu', kind: 'cpu', name: 'CPU', tone: 'cpu' },
  ],
  slotRef: noop,
};
