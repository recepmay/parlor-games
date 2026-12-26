import type { GameMeta } from '@/libraries/constants/games';

import CatalogTile from '@/components/organisms/catalog-tile/catalog-tile';

import styles from './game-grid.module.scss';

export interface GameGridProps {
  games: readonly GameMeta[];
}

/** A tile for each game, as many in a row as fit. */
function GameGrid({ games }: GameGridProps) {
  return (
    <ul className={styles.grid}>
      {games.map((game) => (
        <li key={game.slug}>
          <CatalogTile game={game} />
        </li>
      ))}
    </ul>
  );
}

GameGrid.displayName = 'GameGrid';

export default GameGrid;
