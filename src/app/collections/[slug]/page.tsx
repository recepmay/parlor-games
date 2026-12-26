import type { Metadata } from 'next';

import { notFound } from 'next/navigation';

import CollectionTemplate from '@/components/templates/collection-template/collection-template';
import StructuredData from '@/components/utilities/structured-data/structured-data';
import { COLLECTION_SLUGS, findCollection } from '@/libraries/constants/collections';
import { collectionMetadata } from '@/libraries/utilities/catalog/page-metadata';
import { collectionData } from '@/libraries/utilities/catalog/structured-data';

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return COLLECTION_SLUGS.map((slug) => ({ slug }));
}

export const dynamicParams = false;

export default async function CollectionPage({ params }: CollectionPageProps) {
  const slug = findCollection((await params).slug);
  if (!slug) notFound();

  return (
    <>
      <StructuredData data={collectionData(slug)} />

      <CollectionTemplate slug={slug} />
    </>
  );
}

export async function generateMetadata({ params }: CollectionPageProps): Promise<Metadata> {
  const slug = findCollection((await params).slug);

  return slug ? collectionMetadata(slug) : {};
}
