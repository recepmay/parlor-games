import type { Metadata } from 'next';

import PageTemplate from '@/components/templates/page-template/page-template';
import ProfileTemplate from '@/components/templates/profile-template/profile-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('profile/'),
    description: t('account.profile.metaDescription'),
    robots: { index: false },
    title: t('account.profile.title'),
  };
}

export default function ProfilePage() {
  return (
    <PageTemplate width="column">
      <ProfileTemplate />
    </PageTemplate>
  );
}
