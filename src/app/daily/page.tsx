import type { Metadata } from 'next';

import DailyTemplate from '@/components/templates/daily-template/daily-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export default function DailyPage() {
  return (
    <PageTemplate width="arena">
      <DailyTemplate />
    </PageTemplate>
  );
}

export function generateMetadata(): Metadata {
  const { t } = getTranslator();
  return {
    alternates: canonicalFor('daily/'),
    description: t('daily.metaDescription'),
    title: t('daily.title'),
  };
}
