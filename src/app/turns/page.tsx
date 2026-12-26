import type { Metadata } from 'next';

import PageTemplate from '@/components/templates/page-template/page-template';
import TurnsTemplate from '@/components/templates/turns-template/turns-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('turns/'),
    description: t('turns.metaDescription'),
    title: t('turns.title'),
  };
}

export default function TurnsPage() {
  return (
    <PageTemplate>
      <TurnsTemplate />
    </PageTemplate>
  );
}
