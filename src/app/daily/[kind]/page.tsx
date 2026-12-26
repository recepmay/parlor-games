import type { Metadata } from 'next';

import { notFound } from 'next/navigation';

import DailyTemplate from '@/components/templates/daily-template/daily-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';
import { DAILY_KINDS } from '@/libraries/utilities/progress/daily-challenge';

interface DailyKindPageProps {
  params: Promise<{ kind: string }>;
}

const findKind = (text: string) => DAILY_KINDS.find((kind) => kind === text);

export function generateStaticParams() {
  return DAILY_KINDS.map((kind) => ({ kind }));
}

export const dynamicParams = false;

export default async function DailyKindPage({ params }: DailyKindPageProps) {
  const kind = findKind((await params).kind);
  if (!kind) notFound();

  return (
    <PageTemplate>
      <DailyTemplate kind={kind} />
    </PageTemplate>
  );
}

export async function generateMetadata({ params }: DailyKindPageProps): Promise<Metadata> {
  const kind = findKind((await params).kind);
  if (!kind) return {};
  const { t } = getTranslator();

  return {
    alternates: canonicalFor(`daily/${kind}/`),
    description: t(`daily.metaDescriptions.${kind}`),
    title: t(`daily.titles.${kind}`),
  };
}
