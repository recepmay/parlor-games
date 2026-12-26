'use client';

import { type ChangeEvent, useRef, useState } from 'react';

import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import { useT } from '@/libraries/contexts/i18n-context';
import { showAccountAgain } from '@/libraries/utilities/account/account-state';
import { applyMotion } from '@/libraries/utilities/browser/motion';
import { exportPlayData, importPlayData } from '@/libraries/utilities/progress/play-data';

import styles from '../settings-template.module.scss';

const COPY_FILE_NAME = 'bentolino-results.json';

/** Takes everything to another browser, in a file. */
function CopySection() {
  const { t } = useT();
  const [notice, setNotice] = useState<'loaded' | 'loadFailed' | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadCopy = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const outcome = importPlayData(await file.text());
    // The same file can be chosen again only after the field is emptied.
    input.value = '';
    applyMotion();
    showAccountAgain();
    setNotice(outcome.ok ? 'loaded' : 'loadFailed');
  };

  return (
    <PageSection text={t('settings.copyText')} title={t('settings.copyTitle')}>
      <div className={styles.actions}>
        <Button icon="download" onClick={downloadCopy} variant="secondary">
          {t('settings.save')}
        </Button>

        <Button icon="upload" onClick={() => fileInput.current?.click()} variant="secondary">
          {t('settings.load')}
        </Button>

        <input
          accept="application/json,.json"
          aria-label={t('settings.load')}
          hidden
          onChange={(event) => void loadCopy(event)}
          ref={fileInput}
          type="file"
        />
      </div>

      <p className={styles.notice} role="status">
        {notice && t(`settings.${notice}`)}
      </p>
    </PageSection>
  );
}

function downloadCopy() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([exportPlayData()], { type: 'application/json' }));
  link.download = COPY_FILE_NAME;
  link.click();
  URL.revokeObjectURL(link.href);
}

CopySection.displayName = 'CopySection';

export default CopySection;
