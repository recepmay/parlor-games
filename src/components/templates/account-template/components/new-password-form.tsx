'use client';

import { useState } from 'react';

import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import NewPasswordField from '@/components/molecules/new-password-field/new-password-field';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import ServiceForm from '@/components/molecules/service-form/service-form';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { usePasswordProblem } from '@/libraries/hooks/account/use-password-problem';
import { changePassword } from '@/libraries/utilities/account/account-actions';
import { focusFirstProblem } from '@/libraries/utilities/account/focus-problem';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import styles from '../account-template.module.scss';

/** Reached with the link of an email, which has signed the person in. */
function NewPasswordForm() {
  const { t } = useT();
  const state = useAccount();
  const { status } = state;
  const { isBusy, problem, send } = useAccountRequest();

  const email =
    state.status === 'signedIn'
      ? state.account.email
      : state.status === 'unfinished'
        ? state.email
        : '';

  const about = [email, state.status === 'signedIn' ? state.account.name : ''];
  const findPasswordProblem = usePasswordProblem(about);
  const [password, setPassword] = useState('');
  const [passwordProblem, setPasswordProblem] = useState<string>();
  const [isSaved, setIsSaved] = useState(false);

  const submit = async (form: HTMLFormElement) => {
    const found = findPasswordProblem(password);
    setPasswordProblem(found);
    if (focusFirstProblem(form, { password: found })) return;
    if (await send(() => changePassword(password))) setIsSaved(true);
  };

  if (status === 'checking') return <Text tone="muted">{t('account.checking')}</Text>;

  if (status === 'signedOut') {
    return (
      <>
        <Text tone="muted">{t('account.newPasswordPage.needsLink')}</Text>

        <div className={styles.actions}>
          <ButtonLink href="/forgot-password/" icon="mail" variant="secondary">
            {t('account.newPasswordPage.askLink')}
          </ButtonLink>
        </div>
      </>
    );
  }

  if (isSaved) {
    return (
      <>
        <div ref={focusOnMount} tabIndex={-1}>
          <RequestNotice done={t('account.newPasswordPage.done')} problem={null} />
        </div>

        <div className={styles.actions}>
          <ButtonLink href="/profile/" variant="secondary">
            {t('site.profile')}
          </ButtonLink>
        </div>
      </>
    );
  }

  return (
    <>
      <Text tone="muted">{t('account.newPasswordPage.text')}</Text>

      <ServiceForm onSubmit={submit}>
        {/* Tells a password manager whose password this is. */}
        <input autoComplete="username" hidden name="email" readOnly type="email" value={email} />

        <NewPasswordField
          about={about}
          label={t('account.newPassword')}
          onChange={setPassword}
          onProblem={setPasswordProblem}
          problem={passwordProblem}
          value={password}
        />

        <Button fullWidth isBusy={isBusy} type="submit" variant="start">
          {t('account.newPasswordPage.submit')}
        </Button>

        <RequestNotice problem={problem} />
      </ServiceForm>
    </>
  );
}

NewPasswordForm.displayName = 'NewPasswordForm';

export default NewPasswordForm;
