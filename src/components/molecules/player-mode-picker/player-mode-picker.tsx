'use client';

import classNames from 'classnames';
import { type KeyboardEvent, useId } from 'react';

import type { PlayMode } from '@/types/game';

import ControlField from '@/components/atoms/control-field/control-field';
import Icon from '@/components/atoms/icon/icon';

import styles from './player-mode-picker.module.scss';

export interface PlayerModeOption {
  /** One short line saying what the mode is, for example "Two players, one device". */
  hint: string;
  label: string;
  mode: PlayMode;
}

export interface PlayerModePickerProps {
  label: string;
  onChange: (mode: PlayMode) => void;
  options: readonly PlayerModeOption[];
  value: PlayMode;
}

/**
 * Who is playing, as a row of cards: an icon, a name and a hint each. It is a radio group, so
 * the arrow keys move the choice and only the chosen card is in the tab order.
 * The same picker serves every game, and later the room screen, which is why it knows nothing
 * about any one game: it is given the modes the game offers.
 */
function PlayerModePicker({ label, onChange, options, value }: PlayerModePickerProps) {
  const labelId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    const next = options[(index + step + options.length) % options.length];
    if (next) onChange(next.mode);
  };

  return (
    <ControlField label={label} labelId={labelId}>
      <div
        aria-labelledby={labelId}
        className={classNames(styles.group, options.length === 3 && styles.three)}
        role="radiogroup"
      >
        {options.map((option, index) => {
          const selected = option.mode === value;
          return (
            <button
              aria-checked={selected}
              className={classNames(styles.card, selected && styles.selected)}
              key={option.mode}
              onClick={() => onChange(option.mode)}
              onKeyDown={(event) => onKeyDown(event, index)}
              role="radio"
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              <span aria-hidden="true" className={styles.icon}>
                <Icon name={`mode-${option.mode}`} size={20} />
              </span>
              <span className={styles.name}>{option.label}</span>
              <span className={styles.hint}>{option.hint}</span>
            </button>
          );
        })}
      </div>
    </ControlField>
  );
}

PlayerModePicker.displayName = 'PlayerModePicker';

export default PlayerModePicker;
