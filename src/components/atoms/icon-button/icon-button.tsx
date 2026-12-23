import classNames from 'classnames';

import Icon, { type IconName } from '@/components/atoms/icon/icon';

import styles from './icon-button.module.scss';

export interface IconButtonProps {
  icon: IconName;
  /** Fills the icon, for one that shows whether something is chosen. */
  isFilled?: boolean;
  /** Whether what the button switches is on. */
  isPressed: boolean;
  /** Says what the button switches. The same whether it is on or off. Already translated. */
  label: string;
  onPress: () => void;
}

/** A small round button with only an icon, for something that is switched on and off. */
function IconButton({ icon, isFilled = false, isPressed, label, onPress }: IconButtonProps) {
  return (
    <button
      aria-label={label}
      aria-pressed={isPressed}
      className={classNames(styles.root, isFilled && styles.filled)}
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
