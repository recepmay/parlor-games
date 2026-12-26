'use client';

import Link from 'next/link';
import { useState } from 'react';

import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import FormField from '@/components/molecules/form-field/form-field';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import ServiceForm from '@/components/molecules/service-form/service-form';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { sendPasswordLink } from '@/libraries/utilities/account/account-actions';
import { isEmail } from '@/libraries/utilities/account/account-form';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';

import type { AccountViewProps } from '../account-template';

import styles from '../account-template.module.scss';

/** Never tells whether an address has an account, because that is nobody else's business. */
function ForgotForm({ onMail }: AccountViewProps) {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();
  const [email, setEmail] = useState('');
  const [emailProblem, setEmailProblem] = useState<string>();
  const address = email.trim();

  const submit = async (form: HTMLFormElement) => {
    const found = isEmail(email) ? undefined : t('account.errors.email');
    setEmailProblem(found);
    if (focusFirstProblem(form, { email: found })) return;
    if (await send(() => sendPasswordLink(address))) onMail({ email: address, kind: 'password' });
  };

  return (
    <>
      <Text tone="muted">{t('account.forgot.text')}</Text>

      <ServiceForm onSubmit={submit}>
        <FormField
          autoComplete="username"
          id="forgot-email"
          inputMode="email"
          label={t('account.email')}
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

        <Button fullWidth isBusy={isBusy} type="submit" variant="start">
          {t('account.forgot.submit')}
        </Button>

        <RequestNotice problem={problem} />
      </ServiceForm>

      <Link className={styles.link} href="/sign-in/">
        {t('account.forgot.back')}
      </Link>
    </>
  );
}

ForgotForm.displayName = 'ForgotForm';

export default ForgotForm;
