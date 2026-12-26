import Heading from '@/components/atoms/heading/heading';
import CatalogTile from '@/components/organisms/catalog-tile/catalog-tile';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { getTranslator } from '@/libraries/getters/get-translator';
import { similarGames } from '@/libraries/utilities/catalog/similar-games';

import styles from './more-games.module.scss';

export interface MoreGamesProps {
  slug: GameSlug;
}

/** Four games of the same kind, for when this one has been played enough. */
function MoreGames({ slug }: MoreGamesProps) {
  const { t } = getTranslator();

  return (
    <section aria-labelledby="more-games-heading" className={styles.root}>
      <Heading as="h2" id="more-games-heading" size="lg">
        {t('game.moreLikeThis')}
      </Heading>

      <ul className={styles.grid}>
        {similarGames(slug).map((similarSlug) => {
          const game = getGame(similarSlug);

          return (
            game && (
              <li key={similarSlug}>
                <CatalogTile game={game} />
              </li>
            )
          );
        })}
      </ul>
    </section>
  );
}

MoreGames.displayName = 'MoreGames';

export default MoreGames;
