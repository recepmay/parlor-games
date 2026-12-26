'use client';

import { useState } from 'react';

import type { Account } from '@/libraries/utilities/account/account-state';

import Button from '@/components/molecules/button/button';
import FormField from '@/components/molecules/form-field/form-field';
import PageSection from '@/components/molecules/page-section/page-section';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import ServiceForm from '@/components/molecules/service-form/service-form';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { changeEmail } from '@/libraries/utilities/account/account-actions';
import { isEmail } from '@/libraries/utilities/account/account-form';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';

import styles from '../profile-template.module.scss';

export interface EmailSectionProps {
  account: Account;
}

/** Changing the address somebody signs in with. It is confirmed by email before it counts. */
function EmailSection({ account }: EmailSectionProps) {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();
  const [email, setEmail] = useState('');
  const [emailProblem, setEmailProblem] = useState<string>();
  const [isSent, setIsSent] = useState(false);

  const findProblem = (address: string) => {
    if (!isEmail(address)) return t('account.errors.email');

    return address.toLowerCase() === account.email.toLowerCase()
      ? t('account.profile.emailSame')
      : undefined;
  };

  const submit = async (form: HTMLFormElement) => {
    const address = email.trim();
    const found = findProblem(address);
    setEmailProblem(found);
    setIsSent(false);
    if (focusFirstProblem(form, { email: found })) return;

    if (await send(() => changeEmail(address))) {
      setIsSent(true);
      setEmail('');
    }
  };

  return (
    <PageSection
      text={t('account.profile.emailText', { email: account.email })}
      title={t('account.profile.emailTitle')}
    >
      <ServiceForm onSubmit={submit}>
        <FormField
          autoComplete="email"
          id="new-email"
          inputMode="email"
          label={t('account.profile.newEmail')}
          name="email"
          onChange={(text) => {
            setEmail(text);
            setEmailProblem(undefined);
          }}
          problem={emailProblem}
          required
          type="email"
          value={email}
        />

        <div className={styles.actions}>
          <Button isBusy={isBusy} type="submit" variant="secondary">
            {t('account.profile.changeEmail')}
          </Button>
        </div>

        <RequestNotice done={isSent ? t('account.profile.emailSent') : null} problem={problem} />
      </ServiceForm>
    </PageSection>
  );
}

EmailSection.displayName = 'EmailSection';

export default EmailSection;
