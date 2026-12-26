'use client';

import { useState } from 'react';

import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';
import { showAccountAgain } from '@/libraries/utilities/account/account-state';
import { applyMotion } from '@/libraries/utilities/browser/motion';
import { deletePlayData } from '@/libraries/utilities/progress/play-data';

import styles from '../settings-template.module.scss';

/** Removes everything the site keeps, after asking once more. */
function DeleteSection() {
  const { t } = useT();
  const isSignedIn = useAccount().status === 'signedIn';
  const [step, setStep] = useState<'asking' | 'deleted' | 'start'>('start');

  const deleteAll = () => {
    deletePlayData();
    applyMotion();
    showAccountAgain();
    setStep('deleted');
  };

  return (
    <PageSection
      text={t(isSignedIn ? 'settings.deleteTextAccount' : 'settings.deleteText')}
      title={t('settings.deleteTitle')}
    >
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
    </PageSection>
  );
}

DeleteSection.displayName = 'DeleteSection';

export default DeleteSection;
