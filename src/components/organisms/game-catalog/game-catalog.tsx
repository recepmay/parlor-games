'use client';

import { useState } from 'react';

import Chip from '@/components/atoms/chip/chip';
import GameTile from '@/components/molecules/game-tile/game-tile';
import { CATEGORIES, type Category, type GameMeta, GAMES } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useRecord } from '@/libraries/hooks/use-record';

import styles from './game-catalog.module.scss';

type Filter = 'all' | Category;

function CatalogTile({ game }: { game: GameMeta }) {
  const { maybe, t } = useT();
  const { record } = useRecord(game.slug);
  const played = record.win + record.lose + record.draw;
  return (
    <GameTile
      aka={maybe(`games.${game.slug}.aka`)}
      categoryLabel={t(`categories.${game.category}`)}
      game={game}
      modeLabels={game.modes.map((mode) => t(`modes.${mode}`))}
      recordLabel={played > 0 ? t('home.record', { played, wins: record.win }) : undefined}
      title={t(`games.${game.slug}.title`)}
    />
  );
}

function GameCatalog() {
  const { t } = useT();
  const [filter, setFilter] = useState<Filter>('all');
  const visible = filter === 'all' ? GAMES : GAMES.filter((game) => game.category === filter);

  return (
    <section aria-labelledby="catalog-heading" className={styles.root} id="games">
      <div className={styles.toolbar}>
        <h2 className="visuallyHidden" id="catalog-heading">
          {t('home.catalogHeading')}
        </h2>
        <div aria-label={t('home.filterLabel')} className={styles.filters} role="group">
          <Chip onClick={() => setFilter('all')} selected={filter === 'all'}>
            {t('home.filterAll')}
          </Chip>
          {CATEGORIES.map((category) => (
            <Chip
              key={category}
              onClick={() => setFilter(category)}
              selected={filter === category}
              swatch={`var(--cat-${category})`}
            >
              {t(`categories.${category}`)}
            </Chip>
          ))}
        </div>
        <p className={styles.count} role="status">
          {t('home.count', { count: visible.length })}
        </p>
      </div>
      <ul className={styles.grid} role="list">
        {visible.map((game) => (
          <li key={game.slug}>
            <CatalogTile game={game} />
          </li>
        ))}
      </ul>
    </section>
  );
}

GameCatalog.displayName = 'GameCatalog';

export default GameCatalog;
