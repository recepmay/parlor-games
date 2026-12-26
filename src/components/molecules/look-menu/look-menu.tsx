'use client';

import { useEffect, useId } from 'react';

import Icon from '@/components/atoms/icon/icon';
import LookSettings from '@/components/molecules/look-settings/look-settings';
import { useT } from '@/libraries/contexts/i18n-context';
import { useLook } from '@/libraries/hooks/browser/use-look';
import { applyLook } from '@/libraries/utilities/browser/theme';

import styles from './look-menu.module.scss';

/**
 * The button in the header with the colours behind it. The panel stays open, so that one can look at
 * a few. It is also what keeps the page in step with a choice made elsewhere.
 */
function LookMenu() {
  const { t } = useT();
  const panelId = useId();
  const { palette, theme } = useLook();

  // Chosen in another tab, taken away with all other data, or the device has gone dark.
  useEffect(() => applyLook({ palette, theme }), [palette, theme]);

  return (
    <>
      <button
        aria-label={t('look.title')}
        className={styles.toggle}
        popoverTarget={panelId}
        title={t('look.title')}
        type="button"
      >
        <Icon name="palette" size={20} />
      </button>

      <div
        aria-label={t('look.title')}
        className={styles.panel}
        id={panelId}
        popover="auto"
        role="dialog"
      >
        <LookSettings />
      </div>
    </>
  );
}

LookMenu.displayName = 'LookMenu';

export default LookMenu;
