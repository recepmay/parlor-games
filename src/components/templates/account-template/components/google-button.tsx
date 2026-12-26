'use client';

import Button from '@/components/molecules/button/button';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { signInWithGoogle } from '@/libraries/utilities/account/account-actions';

import styles from '../account-template.module.scss';

/** Signing in at Google instead. The browser leaves the site and comes back to `/auth/`. */
function GoogleButton() {
  const { t } = useT();
  const { isBusy, problem, send } = useAccountRequest();

  return (
    <>
      <p className={styles.divider}>{t('account.or')}</p>

      <Button
        fullWidth
        isBusy={isBusy}
        onClick={() => void send(signInWithGoogle)}
        variant="secondary"
      >
        {t('account.google')}
      </Button>

      <RequestNotice problem={problem} />
    </>
  );
}

GoogleButton.displayName = 'GoogleButton';

export default GoogleButton;
