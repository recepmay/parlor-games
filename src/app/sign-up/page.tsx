import type { Metadata } from 'next';

import AccountTemplate from '@/components/templates/account-template/account-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { hasAccounts } from '@/libraries/constants/account-service';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('sign-up/'),
    description: t('account.signUp.metaDescription'),
    // Nothing to find here while there are no accounts.
    robots: hasAccounts ? undefined : { index: false },
    title: t('account.signUp.title'),
  };
}

export default function SignUpPage() {
  return (
    <PageTemplate width="column">
      <AccountTemplate view="signUp" />
    </PageTemplate>
  );
}
