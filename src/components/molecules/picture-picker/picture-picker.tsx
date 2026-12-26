'use client';

import classNames from 'classnames';

import Icon from '@/components/atoms/icon/icon';
import { useT } from '@/libraries/contexts/i18n-context';
import { PROFILE_PICTURES, type ProfilePicture } from '@/libraries/utilities/progress/profile';
import { initialOf } from '@/libraries/utilities/text/text';

import styles from './picture-picker.module.scss';

export interface PicturePickerProps {
  /** Whose picture it is. The first letter is the choice for no picture. */
  name: string;
  onChange: (picture: ProfilePicture | undefined) => void;
  value?: ProfilePicture;
}

/** The small pictures that others see beside a name. */
function PicturePicker({ name, onChange, value }: PicturePickerProps) {
  const { t } = useT();

  return (
    <div aria-label={t('settings.pictureLabel')} className={styles.root} role="group">
      <button
        aria-label={t('settings.noPicture')}
        aria-pressed={!value}
        className={classNames(styles.picture, !value && styles.chosen)}
        onClick={() => onChange(undefined)}
        type="button"
      >
        <span aria-hidden="true">{initialOf(name)}</span>
      </button>

      {PROFILE_PICTURES.map((picture) => (
        <button
          aria-label={t(`settings.pictures.${picture}`)}
          aria-pressed={value === picture}
          className={classNames(styles.picture, value === picture && styles.chosen)}
          key={picture}
          onClick={() => onChange(picture)}
          type="button"
        >
          <Icon name={picture} size={22} />
        </button>
      ))}
    </div>
  );
}

PicturePicker.displayName = 'PicturePicker';

export default PicturePicker;
