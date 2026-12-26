import type { Metadata } from 'next';

import AccountTemplate from '@/components/templates/account-template/account-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export default function ForgotPasswordPage() {
  return (
    <PageTemplate width="column">
      <AccountTemplate view="forgot" />
    </PageTemplate>
  );
}

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('forgot-password/'),
    description: t('account.forgot.metaDescription'),
    robots: { index: false },
    title: t('account.forgot.title'),
  };
}
