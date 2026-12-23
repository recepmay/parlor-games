import type { Metadata } from 'next';

import { notFound } from 'next/navigation';

import GameTemplate from '@/components/templates/game-template/game-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import { GAME_SLUGS, type GameSlug, getGame } from '@/libraries/constants/games';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

interface GamePageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return GAME_SLUGS.map((slug) => ({ slug }));
}

export const dynamicParams = false;

export default async function GamePage({ params }: GamePageProps) {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) notFound();
  return (
    <PageTemplate width="arena">
      <GameTemplate slug={slug as GameSlug} />
    </PageTemplate>
  );
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) return {};
  const { t } = getTranslator();
  return {
    alternates: canonicalFor(`games/${game.slug}/`),
    description: t(`games.${game.slug}.tagline`),
    title: t(`games.${game.slug}.title`),
  };
}
