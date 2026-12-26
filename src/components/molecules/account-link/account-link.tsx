'use client';

import classNames from 'classnames';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import Avatar from '@/components/atoms/avatar/avatar';
import Icon from '@/components/atoms/icon/icon';
import NavLink from '@/components/molecules/nav-link/nav-link';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';
import { ACCOUNT_PATHS, noticePlace } from '@/libraries/utilities/account/return-place';

import styles from './account-link.module.scss';

/**
 * The way to the account, in the header of every page. On a wide screen it says "Sign in", because a
 * picture alone does not tell that. See `SESSION_SCRIPT` for the moment before it is known who is there.
 */
function AccountLink() {
  const { t } = useT();
  const pathname = usePathname();
  const state = useAccount();
  const account = state.status === 'signedIn' ? state.account : null;
  const isUnfinished = state.status === 'unfinished';
  const hasAccount = account !== null || isUnfinished;
  const label = hasAccount ? t('site.profile') : t('site.signIn');

  useEffect(() => noticePlace(), [pathname]);

  return (
    <NavLink
      aria-label={label}
      className={classNames(
        styles.root,
        !hasAccount && styles.withText,
        state.status === 'checking' && styles.checking
      )}
      href={hasAccount ? '/profile/' : '/sign-in/'}
      paths={ACCOUNT_PATHS}
      title={label}
    >
      {account ? (
        <Avatar name={account.name} photo={account.photo} picture={account.picture} size="sm" />
      ) : (
        <Icon name="mode-solo" size={20} />
      )}

      {!hasAccount && <span className={styles.text}>{t('site.signIn')}</span>}
    </NavLink>
  );
}

AccountLink.displayName = 'AccountLink';

export default AccountLink;
