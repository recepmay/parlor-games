'use client';

import { useState } from 'react';

import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { applyMotion } from '@/libraries/utilities/browser/motion';
import { deletePlayData } from '@/libraries/utilities/progress/play-data';

import styles from '../settings-template.module.scss';
import SettingsSection from './settings-section';

/** Removes everything the site keeps, after asking once more. */
function DeleteSection() {
  const { t } = useT();
  const [step, setStep] = useState<'asking' | 'deleted' | 'start'>('start');

  const deleteAll = () => {
    deletePlayData();
    applyMotion();
    setStep('deleted');
  };

  return (
    <SettingsSection text={t('settings.deleteText')} title={t('settings.deleteTitle')}>
      <div className={styles.actions}>
        {step === 'asking' ? (
          <>
            <Button icon="delete" onClick={deleteAll} variant="accent">
              {t('settings.deleteConfirm')}
            </Button>

            <Button onClick={() => setStep('start')} variant="secondary">
              {t('settings.deleteCancel')}
            </Button>
          </>
        ) : (
          <Button icon="delete" onClick={() => setStep('asking')} variant="secondary">
            {t('settings.delete')}
          </Button>
        )}
      </div>

      <p className={styles.notice} role="status">
        {step === 'deleted' && t('settings.deleted')}
      </p>
    </SettingsSection>
  );
}

DeleteSection.displayName = 'DeleteSection';

export default DeleteSection;
