import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import '@fontsource-variable/bricolage-grotesque/wdth.css';
import '@fontsource-variable/instrument-sans';

import AccountSupport from '@/components/utilities/account-support/account-support';
import OfflineSupport from '@/components/utilities/offline-support/offline-support';
import VisitorStatistics from '@/components/utilities/visitor-statistics/visitor-statistics';
import { DEFAULT_LOCALE } from '@/libraries/constants/dictionaries';
import { GAMES } from '@/libraries/constants/games';
import { SITE_ORIGIN } from '@/libraries/constants/site-address';
import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { getTranslator } from '@/libraries/getters/get-translator';
import { SESSION_SCRIPT } from '@/libraries/utilities/account/account-client';
import { MOTION_SCRIPT } from '@/libraries/utilities/browser/motion';
import {
  DEFAULT_PAGE_COLOUR,
  DEFAULT_PALETTE,
  THEME_SCRIPT,
} from '@/libraries/utilities/browser/theme';
import { RECENT_GAMES_SCRIPT } from '@/libraries/utilities/progress/recent-games';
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
  themeColor: DEFAULT_PAGE_COLOUR,
  width: 'device-width',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script changes the marks on this element, which React would otherwise report as a difference.
    <html
      data-palette={DEFAULT_PALETTE}
      data-theme="dark"
      lang={DEFAULT_LOCALE}
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `${THEME_SCRIPT};${MOTION_SCRIPT};${RECENT_GAMES_SCRIPT};${SESSION_SCRIPT}`,
          }}
        />

        <I18nProvider locale={DEFAULT_LOCALE}>{children}</I18nProvider>

        <AccountSupport />

        <OfflineSupport />

        <VisitorStatistics />
      </body>
    </html>
  );
}
