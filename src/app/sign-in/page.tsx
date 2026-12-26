import type { Metadata } from 'next';

import AccountTemplate from '@/components/templates/account-template/account-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { hasAccounts } from '@/libraries/constants/account-service';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('sign-in/'),
    description: t('account.signIn.metaDescription'),
    // Nothing to find here while there are no accounts.
    robots: hasAccounts ? undefined : { index: false },
    title: t('account.signIn.title'),
  };
}

export default function SignInPage() {
  return (
    <PageTemplate width="column">
      <AccountTemplate view="signIn" />
    </PageTemplate>
  );
}
