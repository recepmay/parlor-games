'use client';

import { useId } from 'react';

import Icon from '@/components/atoms/icon/icon';
import { useT } from '@/libraries/contexts/i18n-context';
import { type Palette, PALETTES, type Theme } from '@/libraries/utilities/browser/theme';

import styles from './palette-picker.module.scss';

export interface PalettePickerProps {
  onChange: (palette: Palette, element: HTMLElement) => void;
  /** The brightness in which the examples are drawn. */
  theme: Theme;
  value: Palette;
}

/** One small table for each set of colours, drawn in those colours. */
function PalettePicker({ onChange, theme, value }: PalettePickerProps) {
  const { t } = useT();
  const groupName = useId();

  return (
    <fieldset className={styles.root}>
      <legend className={styles.legend}>{t('look.palette')}</legend>

      <div className={styles.cards}>
        {PALETTES.map((palette) => (
          <label className={styles.card} data-palette={palette} data-theme={theme} key={palette}>
            <input
              checked={palette === value}
              className="visuallyHidden"
              name={groupName}
              onChange={(event) =>
                onChange(palette, event.currentTarget.closest('label') ?? event.currentTarget)
              }
              type="radio"
              value={palette}
            />

            <span aria-hidden="true" className={styles.example}>
              <i className={styles.band} />

              <i className={styles.arch} />

              <i className={styles.circle} />

              <i className={styles.leaf} />

              <i className={styles.pill} />
            </span>

            <span className={styles.name}>
              {t(`look.palettes.${palette}`)}

              <Icon className={styles.check} name="check" size={16} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

PalettePicker.displayName = 'PalettePicker';

export default PalettePicker;
