import type { PlayMode } from '@/types/game';

import {
  collectionHref,
  collectionOf,
  type CollectionSlug,
  gamesOfCollection,
} from '@/libraries/constants/collections';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { addressOf } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

import { shareImageFor } from './page-metadata';

/** Something described in the words of schema.org, which search engines read. */
export type StructuredData = Readonly<Record<string, unknown>>;

const SCHEMA = 'https://schema.org';

/** The way to a page: where it starts, and what comes after. */
function trailOf(steps: readonly { name: string; path: string }[]): StructuredData {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: steps.map(({ name, path }, index) => ({
      '@type': 'ListItem',
      item: addressOf(path),
      name,
      position: index + 1,
    })),
  };
}

const playModeOf = (modes: readonly PlayMode[]) => [
  ...(modes.some((mode) => mode === 'solo' || mode === 'cpu') ? ['SinglePlayer'] : []),
  ...(modes.some((mode) => mode !== 'solo' && mode !== 'cpu') ? ['MultiPlayer'] : []),
];

export function collectionData(slug: CollectionSlug): StructuredData {
  const { t } = getTranslator();
  const name = t(`collections.items.${slug}.title`);
  const path = collectionHref(slug).slice(1);

  return {
    '@context': SCHEMA,
    '@graph': [
      {
        '@type': 'ItemList',
        itemListElement: gamesOfCollection(slug).map((game, index) => ({
          '@type': 'ListItem',
          name: t(`games.${game.slug}.title`),
          position: index + 1,
          url: addressOf(`games/${game.slug}/`),
        })),
        name,
      },
      trailOf([
        { name: t('site.name'), path: '' },
        { name, path },
      ]),
    ],
  };
}

export function gameData(slug: GameSlug): StructuredData {
  const { t } = getTranslator();
  const { category, modes } = getGame(slug) as NonNullable<ReturnType<typeof getGame>>;
  const collection = collectionOf(category);
  const name = t(`games.${slug}.title`);
  const path = `games/${slug}/`;

  return {
    '@context': SCHEMA,
    '@graph': [
      {
        // Search engines want a second type beside the game: something that can be used.
        '@type': ['VideoGame', 'WebApplication'],
        applicationCategory: 'GameApplication',
        description: t(`games.${slug}.tagline`),
        genre: t(`categories.${category}`),
        image: shareImageFor(slug),
        isAccessibleForFree: true,
        name,
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
        operatingSystem: 'Any',
        playMode: playModeOf(modes),
        url: addressOf(path),
      },
      trailOf([
        { name: t('site.name'), path: '' },
        {
          name: t(`collections.items.${collection}.title`),
          path: collectionHref(collection).slice(1),
        },
        { name, path },
      ]),
    ],
  };
}

export function siteData(): StructuredData {
  const { t } = getTranslator();

  return {
    '@context': SCHEMA,
    '@type': 'WebSite',
    description: t('site.metaDescription'),
    name: t('site.name'),
    url: addressOf(''),
  };
}
