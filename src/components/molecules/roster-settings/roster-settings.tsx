'use client';

import ControlField from '@/components/atoms/control-field/control-field';
import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import TextField from '@/components/atoms/text-field/text-field';
import { PLAYER_NAME_MAX_LENGTH } from '@/libraries/hooks/progress/use-player-names';

import styles from './roster-settings.module.scss';

export interface RosterSettingsProps {
  /** How many people play. Two and fixed in `local`; chosen by the player in `party`. */
  count: number;
  countLabel: string;
  /** Whether the number of players can be changed. */
  isCountEditable: boolean;
  maximum: number;
  minimum: number;
  /** What the field for a seat is called, for example "Name of player 2". */
  nameFieldLabel: (position: number) => string;
  /** The default name of a seat, shown while the field is empty. */
  nameFor: (position: number) => string;
  /** The names as typed, by seat. Blank ones show the default as a placeholder. */
  names: readonly string[];
  namesLabel: string;
  onCountChange: (count: number) => void;
  onNameChange: (position: number, name: string) => void;
}

/** The number of players and what each is called, for the modes where people share a device. */
function RosterSettings({
  count,
  countLabel,
  isCountEditable,
  maximum,
  minimum,
  nameFieldLabel,
  nameFor,
  names,
  namesLabel,
  onCountChange,
  onNameChange,
}: RosterSettingsProps) {
  const counts = Array.from({ length: maximum - minimum + 1 }, (_, index) => minimum + index);

  return (
    <>
      {isCountEditable && (
        <SegmentedControl
          label={countLabel}
          onChange={(value) => onCountChange(Number(value))}
          options={counts.map((value) => ({ label: String(value), value: String(value) }))}
          value={String(count)}
        />
      )}

      <ControlField label={namesLabel} labelId="roster-names-label">
        <ul aria-labelledby="roster-names-label" className={styles.list}>
          {Array.from({ length: count }, (_, position) => (
            <li key={position}>
              <TextField
                autoComplete="off"
                hideLabel
                label={nameFieldLabel(position)}
                maxLength={PLAYER_NAME_MAX_LENGTH}
                onChange={(value) => onNameChange(position, value)}
                placeholder={nameFor(position)}
                value={names[position] ?? ''}
                width="fill"
              />
            </li>
          ))}
        </ul>
      </ControlField>
    </>
  );
}

RosterSettings.displayName = 'RosterSettings';

export default RosterSettings;
