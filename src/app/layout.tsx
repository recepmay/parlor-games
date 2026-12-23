import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource-variable/instrument-sans';

import OfflineSupport from '@/components/utilities/offline-support/offline-support';
import { DEFAULT_LOCALE } from '@/libraries/constants/dictionaries';
import { GAMES } from '@/libraries/constants/games';
import { SITE_ORIGIN } from '@/libraries/constants/site-address';
import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { getTranslator } from '@/libraries/getters/get-translator';
import { RECENT_GAMES_SCRIPT } from '@/libraries/utilities/recent-games';
import '@/styles/app.scss';

const { t } = getTranslator();

export const metadata: Metadata = {
  description: t('site.metaDescription'),
  metadataBase: new URL(SITE_ORIGIN),
  openGraph: { siteName: t('site.name'), type: 'website' },
  title: {
    default: t('site.metaTitle', { count: GAMES.length }),
    template: `%s · ${t('site.name')}`,
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  initialScale: 1,
  themeColor: '#131030',
  width: 'device-width',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script adds a mark to this element, which React would otherwise report as a difference.
    <html lang={DEFAULT_LOCALE} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: RECENT_GAMES_SCRIPT }} />
        <I18nProvider locale={DEFAULT_LOCALE}>{children}</I18nProvider>
        <OfflineSupport />
      </body>
    </html>
  );
}
