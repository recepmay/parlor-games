import type { OnlineGamePickerProps } from './online-game-picker';

export const ONLINE_GAME_PICKER_STUB: OnlineGamePickerProps = {
  label: 'Game',
  onChange: () => undefined,
  options: [
    {
      hint: '2 players',
      icon: 'tic-tac-toe',
      isUnavailable: false,
      title: 'Tic-Tac-Toe',
      value: 'tic-tac-toe',
    },
    {
      hint: '2–6 players',
      icon: 'tic-tac-toe',
      isUnavailable: false,
      title: 'Flappy Bird',
      value: 'flappy-bird',
    },
    {
      hint: '2 players',
      icon: 'tic-tac-toe',
      isUnavailable: true,
      title: 'Four in a Row',
      value: 'four-in-a-row',
    },
  ],
  value: 'tic-tac-toe',
};
