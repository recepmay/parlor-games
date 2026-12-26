import type { Metadata } from 'next';

import PageTemplate from '@/components/templates/page-template/page-template';
import TournamentTemplate from '@/components/templates/tournament-template/tournament-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('tournament/'),
    description: t('tournament.metaDescription'),
    title: t('tournament.title'),
  };
}

export default function TournamentPage() {
  return (
    <PageTemplate>
      <TournamentTemplate />
    </PageTemplate>
  );
}
