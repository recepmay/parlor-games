import classNames from 'classnames';

import Icon from '@/components/atoms/icon/icon';
import { type IconName } from '@/libraries/constants/icons';

import styles from './online-game-picker.module.scss';

export interface OnlineGameOption {
  /** Says how many people the game takes, for example "2 players". Already translated. */
  hint: string;
  icon: IconName;
  /** True when the people in the room are too few or too many for this game. */
  isUnavailable: boolean;
  title: string;
  value: string;
}

export interface OnlineGamePickerProps {
  /** True for guests: they see the choice, and cannot change it. */
  isReadOnly?: boolean;
  /** Names the group, for example "Game". */
  label: string;
  onChange: (value: string) => void;
  options: readonly OnlineGameOption[];
  value: null | string;
}

/** The games a room can play, as a group of cards. Only the host can choose; everybody sees the choice. */
function OnlineGamePicker({
  isReadOnly = false,
  label,
  onChange,
  options,
  value,
}: OnlineGamePickerProps) {
  return (
    <fieldset className={styles.root}>
      <legend className={styles.legend}>{label}</legend>

      <div className={styles.grid}>
        {options.map((option) => (
          <label
            className={classNames(styles.card, option.isUnavailable && styles.unavailable)}
            key={option.value}
          >
            <input
              checked={value === option.value}
              className={styles.input}
              disabled={isReadOnly || option.isUnavailable}
              name={label}
              onChange={() => onChange(option.value)}
              type="radio"
              value={option.value}
            />

            <Icon name={option.icon} size={28} />

            <span className={styles.title}>{option.title}</span>

            <span className={styles.hint}>{option.hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

OnlineGamePicker.displayName = 'OnlineGamePicker';

export default OnlineGamePicker;
