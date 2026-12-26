'use client';

import type { GameMeta } from '@/libraries/constants/games';

import GameTile from '@/components/molecules/game-tile/game-tile';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStars } from '@/libraries/hooks/progress/use-stars';
import { canHaveStars, MAX_STARS } from '@/libraries/utilities/progress/stars';

export interface CatalogTileProps {
  game: GameMeta;
}

/** A game with its name and what this person has reached in it. */
function CatalogTile({ game }: CatalogTileProps) {
  const { maybe, t } = useT();
  const starCount = useStars(game.slug);

  return (
    <GameTile
      aka={maybe(`games.${game.slug}.aka`)}
      categoryLabel={t(`categories.${game.category}`)}
      description={t(`games.${game.slug}.tagline`)}
      game={game}
      modeLabels={game.modes.map((mode) => t(`modes.${mode}`))}
      stars={
        starCount > 0 && canHaveStars(game)
          ? { count: starCount, label: t('stars.count', { count: starCount, total: MAX_STARS }) }
          : undefined
      }
      title={t(`games.${game.slug}.title`)}
    />
  );
}

CatalogTile.displayName = 'CatalogTile';

export default CatalogTile;
