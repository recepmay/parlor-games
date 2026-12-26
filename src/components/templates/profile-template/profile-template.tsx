'use client';

import { type ReactNode, useState } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import { hasAccounts } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';
import { retryAccount } from '@/libraries/utilities/account/account-state';
import { focusOnMount } from '@/libraries/utilities/browser/focus';

import DeleteAccountSection from './components/delete-account-section';
import DetailsSection from './components/details-section';
import EmailSection from './components/email-section';
import FinishForm from './components/finish-form';
import PasswordSection from './components/password-section';
import PhotoSection from './components/photo-section';
import SavedResultsSection from './components/saved-results-section';
import SignOutSection from './components/sign-out-section';
import styles from './profile-template.module.scss';

/** Who somebody is on Bentolino, and everything they can change about it. */
function ProfileTemplate() {
  const { t } = useT();
  const state = useAccount();
  // What somebody just did here. The button they pressed is gone, so this has the focus.
  const [farewell, setFarewell] = useState<'deleted' | 'signedOut' | null>(null);

  const page = (title: string, content: ReactNode) => (
    <div className={styles.root}>
      <Heading as="h1" size="xl">
        {title}
      </Heading>

      {content}
    </div>
  );

  if (!hasAccounts) {
    return page(
      t('account.profile.title'),
      <>
        <Text tone="muted">{t('account.closedText')}</Text>

        <div className={styles.actions}>
          <ButtonLink href="/settings/" icon="settings" variant="secondary">
            {t('site.settings')}
          </ButtonLink>
        </div>
      </>
    );
  }

  switch (state.status) {
    case 'checking':
      return page(t('account.profile.title'), <Text tone="muted">{t('account.checking')}</Text>);

    case 'signedIn':
      return page(
        t('account.profile.title'),
        <>
          <PhotoSection account={state.account} />

          <DetailsSection account={state.account} key={state.account.id} />

          <SavedResultsSection />

          <EmailSection account={state.account} />

          <PasswordSection account={state.account} />

          <SignOutSection onDone={() => setFarewell('signedOut')} />

          <DeleteAccountSection onDone={() => setFarewell('deleted')} />
        </>
      );

    case 'signedOut':
      return page(
        t('account.profile.title'),
        <>
          {farewell && (
            <div ref={focusOnMount} tabIndex={-1}>
              <Text size="lg">{t(`account.profile.${farewell}`)}</Text>
            </div>
          )}

          <Text tone="muted">{t('account.profile.signedOutText')}</Text>

          <div className={styles.actions}>
            <ButtonLink href="/sign-in/" variant="start">
              {t('account.signIn.title')}
            </ButtonLink>

            <ButtonLink href="/sign-up/" variant="secondary">
              {t('account.signUp.title')}
            </ButtonLink>
          </div>
        </>
      );

    case 'unfinished':
      return page(
        t('account.finish.title'),
        <FinishForm
          email={state.email}
          onStop={() => setFarewell('deleted')}
          suggestedName={state.suggestedName}
        />
      );

    case 'unreachable':
      return page(
        t('account.profile.title'),
        <>
          <Text tone="muted">{t('account.unreachable')}</Text>

          <div className={styles.actions}>
            <Button icon="restart" onClick={() => void retryAccount()} variant="secondary">
              {t('account.retry')}
            </Button>
          </div>
        </>
      );
  }
}

ProfileTemplate.displayName = 'ProfileTemplate';

export default ProfileTemplate;
