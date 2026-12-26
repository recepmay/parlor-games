import type { MetadataRoute } from 'next';

import { GAMES } from '@/libraries/constants/games';
import { BASE_PATH } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';
import { DEFAULT_PAGE_COLOUR } from '@/libraries/utilities/browser/theme';

// The site is exported to static files, so the manifest is written at build time.
export const dynamic = 'force-static';

/** Lets people add Bentolino to their home screen, where it opens like an app. */
export default function manifest(): MetadataRoute.Manifest {
  const { t } = getTranslator();

  return {
    background_color: DEFAULT_PAGE_COLOUR,
    categories: ['games', 'entertainment'],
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
    // What a browser recognises the installed app by, whatever else changes here.
    id: `${BASE_PATH}/`,
    name: t('site.metaTitle', { count: GAMES.length }),
    // Shown in the window that asks whether to install.
    screenshots: [
      {
        form_factor: 'narrow',
        sizes: '780x1688',
        src: `${BASE_PATH}/screenshots/phone.png`,
        type: 'image/png',
      },
      {
        form_factor: 'wide',
        sizes: '1280x800',
        src: `${BASE_PATH}/screenshots/desktop.png`,
        type: 'image/png',
      },
    ],
    short_name: t('site.name'),
    // Offered when the icon on the home screen is held down.
    shortcuts: [
      { name: t('daily.title'), url: `${BASE_PATH}/daily/` },
      { name: t('site.playOnline'), url: `${BASE_PATH}/room/` },
    ],
    start_url: `${BASE_PATH}/`,
    theme_color: DEFAULT_PAGE_COLOUR,
  };
}
