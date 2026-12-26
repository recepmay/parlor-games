'use client';

import { useRouter } from 'next/navigation';
import { type ComponentType, useEffect, useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import { hasAccounts } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';
import { keepReturnPlace, readReturnPlace } from '@/libraries/utilities/account/return-place';

import styles from './account-template.module.scss';
import ArrivalView from './components/arrival-view';
import ForgotForm from './components/forgot-form';
import MailNotice, { type SentMail } from './components/mail-notice';
import NewPasswordForm from './components/new-password-form';
import SignInForm from './components/sign-in-form';
import SignUpForm from './components/sign-up-form';

export interface AccountTemplateProps {
  view: AccountView;
}

export type AccountView = 'arrival' | 'forgot' | 'newPasswordPage' | 'signIn' | 'signUp';

export interface AccountViewProps {
  /** An email was sent, and that is the next thing to look at. */
  onMail: (mail: SentMail) => void;
}

const VIEWS: Readonly<Record<AccountView, ComponentType<AccountViewProps>>> = {
  arrival: ArrivalView,
  forgot: ForgotForm,
  newPasswordPage: NewPasswordForm,
  signIn: SignInForm,
  signUp: SignUpForm,
};

/** These have nothing to offer to somebody who is signed in. */
const VIEWS_BEFORE_SIGNING_IN: readonly AccountView[] = ['signIn', 'signUp'];

/** The pages around signing in: one narrow column with one thing to do. */
function AccountTemplate({ view }: AccountTemplateProps) {
  const { t } = useT();
  const router = useRouter();
  const { status } = useAccount();
  const [mail, setMail] = useState<null | SentMail>(null);
  const View = VIEWS[view];

  const isBefore = VIEWS_BEFORE_SIGNING_IN.includes(view);
  const isDone = isBefore && (status === 'signedIn' || status === 'unfinished');

  useEffect(() => {
    if (isBefore) keepReturnPlace();
  }, [isBefore]);

  useEffect(() => {
    // A new account still needs a name, which the profile asks for.
    if (isDone) router.replace(status === 'signedIn' ? readReturnPlace() : '/profile/');
  }, [isDone, router, status]);

  return (
    <div className={styles.root}>
      <Heading as="h1" size="xl">
        {t(mail ? 'account.mail.title' : `account.${view}.title`)}
      </Heading>

      {hasAccounts ? (
        <>
          {/* It stays in the page, so that nothing has to be typed again after a mistake in the address. */}
          <div className={styles.view} hidden={mail !== null}>
            <View onMail={setMail} />
          </div>

          {mail && <MailNotice {...mail} onBack={() => setMail(null)} />}
        </>
      ) : (
        <>
          <Text tone="muted">{t('account.closedText')}</Text>

          <div className={styles.actions}>
            <ButtonLink href="/#games" variant="secondary">
              {t('account.toGames')}
            </ButtonLink>
          </div>
        </>
      )}
    </div>
  );
}

AccountTemplate.displayName = 'AccountTemplate';

export default AccountTemplate;
