import type { RosterSettingsProps } from './roster-settings';

export const ROSTER_SETTINGS_STUB: RosterSettingsProps = {
  count: 3,
  countLabel: 'Players',
  isCountEditable: true,
  maximum: 6,
  minimum: 3,
  nameFieldLabel: (position) => `Name of player ${position + 1}`,
  nameFor: (position) => `Player ${position + 1}`,
  names: [],
  namesLabel: 'Names',
  onCountChange: () => undefined,
  onNameChange: () => undefined,
};
