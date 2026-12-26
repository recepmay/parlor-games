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
import {
  sendConfirmation,
  sendSignInLink,
  signIn,
} from '@/libraries/utilities/account/account-actions';
import { isEmail } from '@/libraries/utilities/account/account-form';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';

import type { AccountViewProps } from '../account-template';

import styles from '../account-template.module.scss';
import GoogleButton from './google-button';

/** With a password, with a link in an email, or at Google. */
function SignInForm({ onMail }: AccountViewProps) {
  const { t } = useT();
  const { isBusy, problem, send, setProblem } = useAccountRequest();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [wantsLink, setWantsLink] = useState(false);
  const [problems, setProblems] = useState<{ email?: string; password?: string }>({});
  const address = email.trim();

  const submit = async (form: HTMLFormElement) => {
    const found = {
      email: isEmail(email) ? undefined : t('account.errors.email'),
      password: wantsLink || password ? undefined : t('account.errors.passwordMissing'),
    };

    setProblems(found);
    if (focusFirstProblem(form, found)) return;

    if (!wantsLink) await send(() => signIn(address, password));
    else if (await send(() => sendSignInLink(address))) onMail({ email: address, kind: 'signIn' });
  };

  return (
    <>
      <Text tone="muted">{t(wantsLink ? 'account.signIn.linkText' : 'account.signIn.text')}</Text>

      <ServiceForm onSubmit={submit}>
        <FormField
          autoComplete="username"
          id="sign-in-email"
          inputMode="email"
          label={t('account.email')}
          name="email"
          onChange={(text) => {
            setEmail(text);
            setProblems({ ...problems, email: undefined });
          }}
          problem={problems.email}
          required
          type="email"
          value={email}
        />

        {!wantsLink && (
          <FormField
            autoComplete="current-password"
            id="current-password"
            label={t('account.password')}
            name="password"
            onChange={(text) => {
              setPassword(text);
              setProblems({ ...problems, password: undefined });
            }}
            problem={problems.password}
            required
            type="password"
            value={password}
          />
        )}

        <Button fullWidth isBusy={isBusy} type="submit" variant="start">
          {t(wantsLink ? 'account.signIn.sendLink' : 'account.signIn.submit')}
        </Button>

        <RequestNotice problem={problem} />

        {problem === 'notConfirmed' && (
          <Button
            icon="mail"
            onClick={() =>
              void send(() => sendConfirmation(address)).then((isSent) => {
                if (isSent) onMail({ email: address, kind: 'signUp' });
              })
            }
            variant="secondary"
          >
            {t('account.signIn.resend')}
          </Button>
        )}
      </ServiceForm>

      {!wantsLink && (
        <Link className={styles.link} href="/forgot-password/">
          {t('account.signIn.forgot')}
        </Link>
      )}

      <button
        className={styles.link}
        onClick={() => {
          setWantsLink(!wantsLink);
          setProblems({});
          setProblem(null);
        }}
        type="button"
      >
        {t(wantsLink ? 'account.signIn.withPassword' : 'account.signIn.withLink')}
      </button>

      <GoogleButton />

      <div className={styles.question}>
        <Text>{t('account.signIn.newHere')}</Text>

        <Link className={styles.link} href="/sign-up/">
          {t('account.signIn.toSignUp')}
        </Link>
      </div>
    </>
  );
}

SignInForm.displayName = 'SignInForm';

export default SignInForm;
