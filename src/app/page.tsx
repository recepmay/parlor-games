import type { Metadata } from 'next';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import GameCatalog from '@/components/organisms/game-catalog/game-catalog';
import RecentGames from '@/components/organisms/recent-games/recent-games';
import PageTemplate from '@/components/templates/page-template/page-template';
import { GAMES } from '@/libraries/constants/games';
import { canonicalFor } from '@/libraries/constants/site-address';
import { getTranslator } from '@/libraries/getters/get-translator';
import { orderForCatalog } from '@/libraries/utilities/catalog-order';

import styles from './page.module.scss';

export const metadata: Metadata = { alternates: canonicalFor('') };

/** The best-known games first, with the colours scattered so none cluster. */
const CATALOG_ORDER = orderForCatalog(GAMES).map((game) => game.slug);

export default function HomePage() {
  const { t } = getTranslator();
  return (
    <PageTemplate>
      <section className={styles.hero}>
        <Heading as="h1" size="hero">
          {t('home.title', { count: GAMES.length })}
        </Heading>
        <Text className={styles.lead} size="lg" tone="muted">
          {t('home.lead')}
        </Text>
        <div className={styles.actions}>
          <ButtonLink href="/room/" icon="mode-online" variant="start">
            {t('home.playOnline')}
          </ButtonLink>
          <ButtonLink href="/daily/" icon="daily" variant="secondary">
            {t('home.daily')}
          </ButtonLink>
        </div>
      </section>
      <RecentGames />
      <GameCatalog slugs={CATALOG_ORDER} />
    </PageTemplate>
  );
}
