import type { PlayerModePickerProps } from './player-mode-picker';

export const PLAYER_MODE_PICKER_STUB: PlayerModePickerProps = {
  label: 'Mode',
  onChange: () => undefined,
  options: [
    { hint: 'Beat your best score', label: 'Solo', mode: 'solo' },
    { hint: 'Play the computer', label: 'Versus CPU', mode: 'cpu' },
    { hint: 'Two people, one device', label: 'Two players', mode: 'local' },
    { hint: 'Three or more take turns', label: 'Party', mode: 'party' },
  ],
  value: 'solo',
};
