import classNames from 'classnames';

import type { IconName } from '@/libraries/constants/icons';

import Icon from '@/components/atoms/icon/icon';

import styles from './icon-button.module.scss';

export interface IconButtonProps {
  icon: IconName;
  isDisabled?: boolean;
  /** Fills the icon, for one that shows whether something is chosen. */
  isFilled?: boolean;
  /** Whether what the button switches is on. Left out for a button that only does something. */
  isPressed?: boolean;
  /** Says what the button does. For a switch the same whether it is on or off. Already translated. */
  label: string;
  onPress: () => void;
}

/** A small round button with only an icon, for a switch or a small action. */
function IconButton({
  icon,
  isDisabled,
  isFilled = false,
  isPressed,
  label,
  onPress,
}: IconButtonProps) {
  return (
    <button
      aria-label={label}
      aria-pressed={isPressed}
      className={classNames(styles.root, isFilled && styles.filled)}
      disabled={isDisabled}
      onClick={onPress}
      title={label}
      type="button"
    >
      <Icon name={icon} size={20} />
    </button>
  );
}

IconButton.displayName = 'IconButton';

export default IconButton;
