import type { Metadata } from 'next';

import ChallengeTemplate from '@/components/templates/challenge-template/challenge-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export default function ChallengePage() {
  return (
    <PageTemplate>
      <ChallengeTemplate />
    </PageTemplate>
  );
}

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('challenge/'),
    description: t('challenge.metaDescription'),
    title: t('challenge.title'),
  };
}
