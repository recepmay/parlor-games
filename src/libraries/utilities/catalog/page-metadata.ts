import type { Metadata } from 'next';

import {
  collectionHref,
  collectionOf,
  type CollectionSlug,
} from '@/libraries/constants/collections';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { addressOf, canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

/** What link previews ask for. `scripts/build-share-images.mjs` draws the pictures in this size. */
const SHARE_IMAGE_SIZE = { height: 630, width: 1200 };

export const shareImageFor = (slug: GameSlug) => addressOf(`share/${slug}.png`);

export function collectionMetadata(slug: CollectionSlug): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor(collectionHref(slug).slice(1)),
    description: t(`collections.items.${slug}.metaDescription`),
    title: t('collections.metaTitle', { title: t(`collections.items.${slug}.title`) }),
  };
}

/** The title and description that a game has in search results and link previews. */
export function gameMetadata(slug: GameSlug): Metadata {
  const { t } = getTranslator();
  const { category, modes } = getGame(slug) as NonNullable<ReturnType<typeof getGame>>;
  const name = t(`games.${slug}.title`);
  const ways = new Intl.ListFormat('en', { type: 'disjunction' });

  const title = t('game.metaTitle', {
    kind: t(`collections.items.${collectionOf(category)}.single`),
    title: name,
  });

  const description = t('game.metaDescription', {
    tagline: t(`games.${slug}.tagline`),
    ways: ways.format(modes.map((mode) => t(`game.ways.${mode}`))),
  });

  const image = { ...SHARE_IMAGE_SIZE, alt: name, url: shareImageFor(slug) };

  return {
    alternates: canonicalFor(`games/${slug}/`),
    description,
    openGraph: { images: [image], siteName: t('site.name'), type: 'website' },
    title,
    twitter: { card: 'summary_large_image', images: [image] },
  };
}
