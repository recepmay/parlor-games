import type { CollectionSlug } from '@/libraries/constants/collections';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import CollectionLinks from '@/components/organisms/collection-links/collection-links';
import GameGrid from '@/components/organisms/game-grid/game-grid';
import PageTemplate from '@/components/templates/page-template/page-template';
import { gamesOfCollection } from '@/libraries/constants/collections';
import { getTranslator } from '@/libraries/getters/get-translator';
import { orderForCatalog } from '@/libraries/utilities/catalog/catalog-order';

import styles from './collection-template.module.scss';

export interface CollectionTemplateProps {
  slug: CollectionSlug;
}

/** All games of one kind on a page of their own. */
function CollectionTemplate({ slug }: CollectionTemplateProps) {
  const { t } = getTranslator();
  const games = orderForCatalog(gamesOfCollection(slug));

  return (
    <PageTemplate>
      <header className={styles.header}>
        <ButtonLink className={styles.back} href="/#games" icon="back" size="sm" variant="ghost">
          {t('game.back')}
        </ButtonLink>

        <Heading as="h1" size="xl">
          {t(`collections.items.${slug}.title`)}
        </Heading>

        <Text size="lg" tone="muted">
          {t(`collections.items.${slug}.lead`)}
        </Text>
      </header>

      <GameGrid games={games} />

      <CollectionLinks current={slug} />
    </PageTemplate>
  );
}

CollectionTemplate.displayName = 'CollectionTemplate';

export default CollectionTemplate;
