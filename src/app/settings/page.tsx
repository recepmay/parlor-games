import type { Metadata } from 'next';

import PageTemplate from '@/components/templates/page-template/page-template';
import SettingsTemplate from '@/components/templates/settings-template/settings-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('settings/'),
    description: t('settings.metaDescription'),
    // About one device, so it is empty for everybody who comes from a search engine.
    robots: { index: false },
    title: t('settings.title'),
  };
}

export default function SettingsPage() {
  return (
    <PageTemplate width="column">
      <SettingsTemplate />
    </PageTemplate>
  );
}
