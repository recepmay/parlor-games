'use client';

import Link from 'next/link';

import { hasAccounts } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';

import styles from './account-invite.module.scss';

/** Beside results that would be a pity to lose. Shows nothing to somebody who has an account. */
function AccountInvite() {
  const { t } = useT();
  const { status } = useAccount();

  if (!hasAccounts || status !== 'signedOut') return null;

  return (
    <p className={styles.root}>
      <span>{t('account.invite')}</span>

      <Link href="/sign-up/">{t('account.inviteLink')}</Link>
    </p>
  );
}

AccountInvite.displayName = 'AccountInvite';

export default AccountInvite;
