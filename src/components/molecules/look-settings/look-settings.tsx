'use client';

import SegmentedControl from '@/components/atoms/segmented-control/segmented-control';
import PalettePicker from '@/components/molecules/palette-picker/palette-picker';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLook } from '@/libraries/hooks/browser/use-look';
import { switchPalette, switchTheme, THEME_CHOICES } from '@/libraries/utilities/browser/theme';

import styles from './look-settings.module.scss';

/** How the site looks: dark or light, and in which colours. Every choice is seen at once. */
function LookSettings() {
  const { t } = useT();
  const { choice, palette, theme } = useLook();

  return (
    <div className={styles.root}>
      <SegmentedControl
        label={t('look.brightness')}
        onChange={(next) => switchTheme(next, document.activeElement ?? document.body)}
        options={THEME_CHOICES.map((value) => ({ label: t(`look.${value}`), value }))}
        value={choice}
      />

      <PalettePicker onChange={switchPalette} theme={theme} value={palette} />
    </div>
  );
}

LookSettings.displayName = 'LookSettings';

export default LookSettings;
