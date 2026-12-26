'use client';

import Link from 'next/link';
import { useState } from 'react';

import Text from '@/components/atoms/text/text';
import AgreeField from '@/components/molecules/agree-field/agree-field';
import Button from '@/components/molecules/button/button';
import FormField from '@/components/molecules/form-field/form-field';
import NewPasswordField from '@/components/molecules/new-password-field/new-password-field';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import ServiceForm from '@/components/molecules/service-form/service-form';
import { LOWEST_AGE } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { usePasswordProblem } from '@/libraries/hooks/account/use-password-problem';
import {
  PLAYER_NAME_MAX_LENGTH,
  usePlayerNames,
} from '@/libraries/hooks/progress/use-player-names';
import { signUp } from '@/libraries/utilities/account/account-actions';
import { cleanName, isEmail } from '@/libraries/utilities/account/account-form';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';

import type { AccountViewProps } from '../account-template';

import styles from '../account-template.module.scss';
import GoogleButton from './google-button';

interface Problems {
  agree?: string;
  email?: string;
  name?: string;
  password?: string;
}

function SignUpForm({ onMail }: AccountViewProps) {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();
  const { names } = usePlayerNames();
  const [typedName, setTypedName] = useState<null | string>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hasAgreed, setHasAgreed] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  // Who plays here already does not have to type it again.
  const name = typedName ?? names[0] ?? '';
  const address = email.trim();
  const about = [name, address];
  const findPasswordProblem = usePasswordProblem(about);

  const submit = async (form: HTMLFormElement) => {
    const found: Problems = {
      agree: hasAgreed ? undefined : t('account.errors.agree', { age: LOWEST_AGE }),
      email: isEmail(email) ? undefined : t('account.errors.email'),
      name: cleanName(name) ? undefined : t('account.errors.name'),
      password: findPasswordProblem(password),
    };

    setProblems(found);
    if (focusFirstProblem(form, { ...found })) return;

    if (await send(() => signUp(address, password, cleanName(name))))
      onMail({ email: address, kind: 'signUp' });
  };

  const setProblem = (field: keyof Problems, problem?: string) =>
    setProblems((before) => ({ ...before, [field]: problem }));

  return (
    <>
      <Text tone="muted">{t('account.signUp.text')}</Text>

      <ServiceForm onSubmit={submit}>
        <FormField
          autoComplete="nickname"
          hint={t('account.nameHint')}
          id="sign-up-name"
          label={t('room.nameLabel')}
          maxLength={PLAYER_NAME_MAX_LENGTH}
          name="name"
          onChange={(text) => {
            setTypedName(text);
            setProblem('name');
          }}
          problem={problems.name}
          required
          value={name}
        />

        <FormField
          autoComplete="username"
          id="sign-up-email"
          inputMode="email"
          label={t('account.email')}
          name="email"
          onChange={(text) => {
            setEmail(text);
            setProblem('email');
          }}
          problem={problems.email}
          required
          type="email"
          value={email}
        />

        <NewPasswordField
          about={about}
          label={t('account.password')}
          onChange={setPassword}
          onProblem={(problemFound) => setProblem('password', problemFound)}
          problem={problems.password}
          value={password}
        />

        <AgreeField
          isChecked={hasAgreed}
          onChange={(isChecked) => {
            setHasAgreed(isChecked);
            setProblem('agree');
          }}
          problem={problems.agree}
        />

        <Button fullWidth isBusy={isBusy} type="submit" variant="start">
          {t('account.signUp.submit')}
        </Button>

        <RequestNotice problem={problem} />
      </ServiceForm>

      <GoogleButton />

      <div className={styles.question}>
        <Text>{t('account.signUp.known')}</Text>

        <Link className={styles.link} href="/sign-in/">
          {t('account.signUp.toSignIn')}
        </Link>
      </div>
    </>
  );
}

SignUpForm.displayName = 'SignUpForm';

export default SignUpForm;
