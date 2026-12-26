import classNames from 'classnames';

import type { ProfilePicture } from '@/libraries/utilities/progress/profile';

import Icon from '@/components/atoms/icon/icon';
import { initialOf } from '@/libraries/utilities/text/text';

import styles from './avatar.module.scss';

export interface AvatarProps {
  className?: string;
  /** Whose it is. The first letter stands in for a missing picture. */
  name: string;
  picture?: ProfilePicture;
  /** `lg` is for the page about one person. */
  size?: 'lg' | 'md';
}

/** The picture of a person, always beside their name. It takes the colour `--seat-color` when there is one. */
function Avatar({ className, name, picture, size = 'md' }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={classNames(styles.root, styles[size], className)}
      data-initial={picture ? undefined : initialOf(name)}
    >
      {picture && <Icon name={picture} size={size === 'lg' ? 32 : 20} />}
    </span>
  );
}

Avatar.displayName = 'Avatar';

export default Avatar;
