'use client';

import { useState } from 'react';

import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { deleteAccount } from '@/libraries/utilities/account/account-actions';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from '../profile-template.module.scss';

export interface DeleteAccountSectionProps {
  onDone: () => void;
}

/** Deletes the account for good, after asking once more. */
function DeleteAccountSection({ onDone }: DeleteAccountSectionProps) {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();
  const [isAsking, setIsAsking] = useState(false);
  const [hasAsked, setHasAsked] = useState(false);

  return (
    <PageSection text={t('account.profile.deleteText')} title={t('account.profile.deleteTitle')}>
      <div className={styles.actions}>
        {isAsking ? (
          <>
            <Button
              icon="delete"
              isBusy={isBusy}
              onClick={() =>
                void send(deleteAccount).then((isDone) => {
                  if (isDone) onDone();
                })
              }
              ref={focusOnMount}
              variant="accent"
            >
              {t('account.profile.deleteConfirm')}
            </Button>

            <Button
              isBusy={isBusy}
              onClick={() => {
                setIsAsking(false);
                setHasAsked(true);
              }}
              variant="secondary"
            >
              {t('account.profile.deleteCancel')}
            </Button>
          </>
        ) : (
          <Button
            icon="delete"
            onClick={() => setIsAsking(true)}
            // Back where they were before the question.
            ref={hasAsked ? focusOnMount : undefined}
            variant="secondary"
          >
            {t('account.profile.delete')}
          </Button>
        )}
      </div>

      <RequestNotice problem={problem} />
    </PageSection>
  );
}

DeleteAccountSection.displayName = 'DeleteAccountSection';

export default DeleteAccountSection;
