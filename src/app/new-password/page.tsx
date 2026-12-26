import type { Metadata } from 'next';

import AccountTemplate from '@/components/templates/account-template/account-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('new-password/'),
    description: t('account.newPasswordPage.metaDescription'),
    robots: { index: false },
    title: t('account.newPasswordPage.title'),
  };
}

export default function NewPasswordPage() {
  return (
    <PageTemplate width="column">
      <AccountTemplate view="newPasswordPage" />
    </PageTemplate>
  );
}
