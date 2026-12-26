import type { Metadata } from 'next';

import PageTemplate from '@/components/templates/page-template/page-template';
import ResultsTemplate from '@/components/templates/results-template/results-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('results/'),
    description: t('results.metaDescription'),
    // About one device, so it is empty for everybody who comes from a search engine.
    robots: { index: false },
    title: t('results.title'),
  };
}

export default function ResultsPage() {
  return (
    <PageTemplate width="column">
      <ResultsTemplate />
    </PageTemplate>
  );
}
