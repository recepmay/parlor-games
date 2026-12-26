import classNames from 'classnames';

import type { ProfilePicture } from '@/libraries/utilities/progress/profile';

import Icon from '@/components/atoms/icon/icon';
import { initialOf } from '@/libraries/utilities/text/text';

import styles from './avatar.module.scss';

export interface AvatarProps {
  className?: string;
  /** Whose it is. The first letter stands in for a missing picture. */
  name: string;
  /** A photo, as an address that is kept on the device. It goes before the picture. */
  photo?: null | string;
  picture?: ProfilePicture;
  /** `sm` fits in the header. `lg` is for the page about one person. */
  size?: 'lg' | 'md' | 'sm';
}

const ICON_SIZES = { lg: 32, md: 20, sm: 16 };

/** The picture of a person, always beside their name. It takes the colour `--seat-color` when there is one. */
function Avatar({ className, name, photo, picture, size = 'md' }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={classNames(styles.root, styles[size], className)}
      data-initial={photo || picture ? undefined : initialOf(name)}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- it is kept on the device, so there is nothing to load
        <img alt="" className={styles.photo} src={photo} />
      ) : (
        picture && <Icon name={picture} size={ICON_SIZES[size]} />
      )}
    </span>
  );
}

Avatar.displayName = 'Avatar';

export default Avatar;
