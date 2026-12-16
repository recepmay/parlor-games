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

export const metadata: Metadata = {
  description: t('site.metaDescription'),
  title: {
    default: t('site.metaTitle', { count: GAMES.length }),
    template: `%s · ${t('site.name')}`,
  },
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
