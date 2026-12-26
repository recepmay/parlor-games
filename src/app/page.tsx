import type { Metadata } from 'next';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import CollectionLinks from '@/components/organisms/collection-links/collection-links';
import DailyToday from '@/components/organisms/daily-today/daily-today';
import GameCatalog from '@/components/organisms/game-catalog/game-catalog';
import RecentGames from '@/components/organisms/recent-games/recent-games';
import PageTemplate from '@/components/templates/page-template/page-template';
import StructuredData from '@/components/utilities/structured-data/structured-data';
import { GAMES } from '@/libraries/constants/games';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';
import { orderForCatalog } from '@/libraries/utilities/catalog/catalog-order';
import { siteData } from '@/libraries/utilities/catalog/structured-data';

import styles from './page.module.scss';

export const metadata: Metadata = { alternates: canonicalFor('') };

/** The best-known games first, with the colours scattered so none cluster. */
const CATALOG_ORDER = orderForCatalog(GAMES).map((game) => game.slug);

export default function HomePage() {
  const { t } = getTranslator();

  return (
    <PageTemplate>
      <StructuredData data={siteData()} />

      <section className={styles.hero}>
        <div className={styles.welcome}>
          <Heading as="h1" className={styles.title} size="hero">
            {t('home.title', { count: GAMES.length })}
          </Heading>

          <Text className={styles.lead} size="lg" tone="muted">
            {t('home.lead')}
          </Text>

          <ButtonLink href="/room/" icon="mode-online" variant="accent">
            {t('home.playOnline')}
          </ButtonLink>
        </div>

        <DailyToday />
      </section>

      <RecentGames />

      <GameCatalog slugs={CATALOG_ORDER} />

      <CollectionLinks />
    </PageTemplate>
  );
}
