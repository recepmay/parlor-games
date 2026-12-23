import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource-variable/instrument-sans';

import { DEFAULT_LOCALE } from '@/libraries/constants/dictionaries';
import { GAMES } from '@/libraries/constants/games';
import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { getTranslator } from '@/libraries/getters/get-translator';
import '@/styles/app.scss';

const { t } = getTranslator();

// Link previews in chat apps need full addresses. The deploy workflow sets the real one.
const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_ORIGIN || 'http://localhost:3000';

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
    <html lang={DEFAULT_LOCALE}>
      <body>
        <I18nProvider locale={DEFAULT_LOCALE}>{children}</I18nProvider>
      </body>
    </html>
  );
}
