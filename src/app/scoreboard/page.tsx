import type { Metadata } from 'next';

import PageTemplate from '@/components/templates/page-template/page-template';
import ScoreboardTemplate from '@/components/templates/scoreboard-template/scoreboard-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('scoreboard/'),
    description: t('scoreboard.metaDescription'),
    title: t('scoreboard.title'),
  };
}

export default function ScoreboardPage() {
  return (
    <PageTemplate width="column">
      <ScoreboardTemplate />
    </PageTemplate>
  );
}
