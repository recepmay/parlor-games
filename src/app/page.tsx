import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import GameCatalog from '@/components/organisms/game-catalog/game-catalog';
import RecentGames from '@/components/organisms/recent-games/recent-games';
import PageTemplate from '@/components/templates/page-template/page-template';
import { GAMES } from '@/libraries/constants/games';
import { getTranslator } from '@/libraries/getters/get-translator';

import styles from './page.module.scss';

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
        </div>
      </section>
      <RecentGames />
      <GameCatalog />
    </PageTemplate>
  );
}
