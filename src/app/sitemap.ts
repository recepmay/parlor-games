import type { MetadataRoute } from 'next';

import { GAME_SLUGS } from '@/libraries/constants/games';
import { addressOf } from '@/libraries/constants/site-address';

// The site is exported to static files, so the list is written at build time.
export const dynamic = 'force-static';

/** Every page a search engine should know. Pages about one device, such as the results, are left out. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['', 'daily/', 'room/', ...GAME_SLUGS.map((slug) => `games/${slug}/`)];
  return paths.map((path) => ({ url: addressOf(path) }));
}
