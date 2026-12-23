import type { MetadataRoute } from 'next';

import { GAMES } from '@/libraries/constants/games';
import { BASE_PATH } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

// The site is exported to static files, so the manifest is written at build time.
export const dynamic = 'force-static';

const BACKGROUND_COLOR = '#131030';

/** Lets people add Parlor to their home screen, where it opens like an app. */
export default function manifest(): MetadataRoute.Manifest {
  const { t } = getTranslator();
  return {
    background_color: BACKGROUND_COLOR,
    description: t('site.metaDescription'),
    display: 'standalone',
    icons: [
      { sizes: '192x192', src: `${BASE_PATH}/icons/icon-192.png`, type: 'image/png' },
      { sizes: '512x512', src: `${BASE_PATH}/icons/icon-512.png`, type: 'image/png' },
      {
        purpose: 'maskable',
        sizes: '512x512',
        src: `${BASE_PATH}/icons/icon-maskable-512.png`,
        type: 'image/png',
      },
    ],
    name: t('site.metaTitle', { count: GAMES.length }),
    short_name: t('site.name'),
    start_url: `${BASE_PATH}/`,
    theme_color: BACKGROUND_COLOR,
  };
}
