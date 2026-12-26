import type { Metadata } from 'next';

import Heading from '@/components/atoms/heading/heading';
import DailyCalendar from '@/components/organisms/daily-calendar/daily-calendar';
import DailyToday from '@/components/organisms/daily-today/daily-today';
import PageTemplate from '@/components/templates/page-template/page-template';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';

import styles from './page.module.scss';

export default function DailyPage() {
  const { t } = getTranslator();

  return (
    <PageTemplate width="column">
      <div className={styles.root}>
        <Heading as="h1" size="xl">
          {t('daily.title')}
        </Heading>

        <DailyToday />

        <DailyCalendar />
      </div>
    </PageTemplate>
  );
}

export function generateMetadata(): Metadata {
  const { t } = getTranslator();

  return {
    alternates: canonicalFor('daily/'),
    description: t('daily.metaDescription'),
    title: t('daily.title'),
  };
}
