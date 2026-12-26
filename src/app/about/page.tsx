import type { Metadata } from 'next';

import AboutTemplate from '@/components/templates/about-template/about-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

export default function AboutPage() {
  return <AboutTemplate />;
}

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('about/'),
    description: t('about.metaDescription'),
    title: t('about.title'),
  };
}
