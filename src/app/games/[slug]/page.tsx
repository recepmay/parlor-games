import type { Metadata } from 'next';

import { notFound } from 'next/navigation';

import MoreGames from '@/components/organisms/more-games/more-games';
import GameTemplate from '@/components/templates/game-template/game-template';
import PageTemplate from '@/components/templates/page-template/page-template';
import StructuredData from '@/components/utilities/structured-data/structured-data';
import { GAME_SLUGS, type GameSlug, getGame } from '@/libraries/constants/games';
import { gameMetadata } from '@/libraries/utilities/catalog/page-metadata';
import { gameData } from '@/libraries/utilities/catalog/structured-data';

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
    <PageTemplate>
      <StructuredData data={gameData(game.slug)} />

      <GameTemplate slug={slug as GameSlug} />

      <MoreGames slug={slug as GameSlug} />
    </PageTemplate>
  );
}

export async function generateMetadata({ params }: GamePageProps): Promise<Metadata> {
  const { slug } = await params;
  const game = getGame(slug);
  if (!game) return {};

  return gameMetadata(game.slug);
}
