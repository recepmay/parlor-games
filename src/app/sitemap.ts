import type { MetadataRoute } from 'next';

import { hasAccounts } from '@/libraries/constants/account-service';
import { COLLECTION_SLUGS, collectionHref } from '@/libraries/constants/collections';
import { GAME_SLUGS } from '@/libraries/constants/games';
import { addressOf } from '@/libraries/constants/site-address';
import { DAILY_KINDS } from '@/libraries/utilities/progress/daily-challenge';

// The site is exported to static files, so the list is written at build time.
export const dynamic = 'force-static';

/** Every page a search engine should know. Pages about one device, such as the results, are left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '',
    'about/',
    ...COLLECTION_SLUGS.map((slug) => collectionHref(slug).slice(1)),
    'daily/',
    ...DAILY_KINDS.map((kind) => `daily/${kind}/`),
    'room/',
    'scoreboard/',
    ...(hasAccounts ? ['sign-in/', 'sign-up/'] : []),
    'tournament/',
    'turns/',
    ...GAME_SLUGS.map((slug) => `games/${slug}/`),
  ];

  return paths.map((path) => ({ url: addressOf(path) }));
}
