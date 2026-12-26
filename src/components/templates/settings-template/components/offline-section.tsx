'use client';

import { useState } from 'react';

import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import { useT } from '@/libraries/contexts/i18n-context';
import { saveAllGames, type SaveProgress } from '@/libraries/utilities/browser/offline';

import styles from '../settings-template.module.scss';

/** Keeps every game on the device, for playing without internet. */
function OfflineSection() {
  const { t } = useT();
  const [progress, setProgress] = useState<null | SaveProgress>(null);
  const isSaving = progress?.status === 'saving';

  const save = () => {
    setProgress({ savedCount: 0, status: 'saving', totalCount: 1 });
    void saveAllGames(setProgress);
  };

  return (
    <PageSection text={t('settings.offlineText')} title={t('settings.offlineTitle')}>
      {progress?.status !== 'done' && (
        <div className={styles.actions}>
          <Button disabled={isSaving} icon="download" onClick={save} variant="secondary">
            {t('settings.offlineSave')}
          </Button>
        </div>
      )}

      <p className={styles.notice} role="status">
        {progress?.status === 'done' && t('settings.offlineDone')}

        {progress?.status === 'failed' && t('settings.offlineFailed')}

        {isSaving &&
          t('settings.offlineSaving', {
            percent: Math.floor((progress.savedCount / progress.totalCount) * 100),
          })}
      </p>
    </PageSection>
  );
}

OfflineSection.displayName = 'OfflineSection';

export default OfflineSection;
