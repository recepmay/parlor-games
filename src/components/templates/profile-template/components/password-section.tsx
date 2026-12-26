'use client';

import { useState } from 'react';

import type { Account } from '@/libraries/utilities/account/account-state';

import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { sendPasswordLink } from '@/libraries/utilities/account/account-actions';

import styles from '../profile-template.module.scss';

export interface PasswordSectionProps {
  account: Account;
}

/** Also for people who came with Google and have no password yet. */
function PasswordSection({ account: { email } }: PasswordSectionProps) {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();
  const [isSent, setIsSent] = useState(false);

  return (
    <PageSection
      text={t('account.profile.passwordText')}
      title={t('account.profile.passwordTitle')}
    >
      <div className={styles.actions}>
        <Button
          icon="mail"
          isBusy={isBusy}
          onClick={() => void send(() => sendPasswordLink(email)).then(setIsSent)}
          variant="secondary"
        >
          {t('account.profile.passwordSend')}
        </Button>
      </div>

      <RequestNotice
        done={isSent ? t('account.profile.passwordSent', { email }) : null}
        problem={problem}
      />
    </PageSection>
  );
}

PasswordSection.displayName = 'PasswordSection';

export default PasswordSection;
