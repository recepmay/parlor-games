'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';

import type { PlayMode } from '@/types/game';

import Chip from '@/components/atoms/chip/chip';
import Icon from '@/components/atoms/icon/icon';
import Select from '@/components/atoms/select/select';
import Button from '@/components/molecules/button/button';
import GameTile from '@/components/molecules/game-tile/game-tile';
import {
  CATEGORIES,
  type Category,
  type GameMeta,
  type GameSlug,
  getGame,
} from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useRecord } from '@/libraries/hooks/use-record';
import { matchesSearch } from '@/libraries/utilities/game-search';

import styles from './game-catalog.module.scss';

type Filter = 'all' | Category;
type ModeFilter = 'all' | PlayMode;

const MODE_FILTERS: readonly PlayMode[] = ['solo', 'cpu', 'local', 'party', 'online'];

export interface GameCatalogProps {
  /**
   * Every game, in the order to show them. Working out that order takes a noticeable while, so it is
   * done once when the site is built, see `orderForCatalog`.
   */
  slugs: readonly GameSlug[];
}

function CatalogTile({ game }: { game: GameMeta }) {
  const { maybe, t } = useT();
  const { record } = useRecord(game.slug);
  const played = record.win + record.lose + record.draw;
  return (
    <GameTile
      aka={maybe(`games.${game.slug}.aka`)}
      categoryLabel={t(`categories.${game.category}`)}
      description={t(`games.${game.slug}.tagline`)}
      game={game}
      modeLabels={game.modes.map((mode) => t(`modes.${mode}`))}
      recordLabel={played > 0 ? t('home.record', { played, wins: record.win }) : undefined}
      title={t(`games.${game.slug}.title`)}
    />
  );
}

function GameCatalog({ slugs }: GameCatalogProps) {
  const { maybe, t } = useT();
  const [search, setSearch] = useState('');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [chosenFilter, setFilter] = useState<Filter | null>(null);

  // The game page's category tag links here as `/?category=<name>#games`. Until the visitor picks a
  // filter themselves, that category is the one shown.
  const requestedCategory = useSyncExternalStore(
    subscribeToNothing,
    readRequestedCategory,
    () => null
  );
  const filter: Filter = chosenFilter ?? requestedCategory ?? 'all';

  const orderedGames = useMemo(
    () => slugs.map((slug) => getGame(slug)).filter((game) => game !== undefined),
    [slugs]
  );
  const visible = orderedGames.filter(
    (game) =>
      (filter === 'all' || game.category === filter) &&
      (modeFilter === 'all' || game.modes.includes(modeFilter)) &&
      matchesSearch(
        {
          aka: maybe(`games.${game.slug}.aka`),
          categoryLabel: t(`categories.${game.category}`),
          modes: game.modes,
          tagline: t(`games.${game.slug}.tagline`),
          title: t(`games.${game.slug}.title`),
        },
        search
      )
  );
  const isFiltered = filter !== 'all' || modeFilter !== 'all' || search.trim() !== '';
  const clearFilters = () => {
    setSearch('');
    setModeFilter('all');
    setFilter('all');
  };

  return (
    <section aria-labelledby="catalog-heading" className={styles.root} id="games">
      <div className={styles.toolbar}>
        <h2 className="visuallyHidden" id="catalog-heading">
          {t('home.catalogHeading')}
        </h2>
        <div className={styles.searchRow}>
          <div className={styles.search} role="search">
            <Icon className={styles.searchIcon} name="search" size={20} />
            <input
              aria-label={t('home.searchLabel')}
              autoComplete="off"
              className={styles.searchInput}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('home.searchPlaceholder')}
              type="search"
              value={search}
            />
          </div>
          <div className={styles.mode}>
            <Select
              label={t('home.modeFilterLabel')}
              labelHidden
              onChange={setModeFilter}
              options={[
                { label: t('home.filterAnyMode'), value: 'all' },
                ...MODE_FILTERS.map((mode) => ({ label: t(`modes.${mode}`), value: mode })),
              ]}
              value={modeFilter}
            />
          </div>
        </div>
        <div className={styles.filterRow}>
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
      </div>
      {visible.length === 0 && (
        <div className={styles.empty}>
          <p>{t('home.noResults')}</p>
          <Button onClick={clearFilters} variant="secondary">
            {t('home.clearFilters')}
          </Button>
        </div>
      )}
      {isFiltered && visible.length > 0 && (
        <p className={styles.clearRow}>
          <Button onClick={clearFilters} size="sm" variant="ghost">
            {t('home.clearFilters')}
          </Button>
        </p>
      )}
      <ul className={styles.grid}>
        {visible.map((game) => (
          <li key={game.slug}>
            <CatalogTile game={game} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function readRequestedCategory(): Category | null {
  const requested = new URLSearchParams(window.location.search).get('category');
  return CATEGORIES.find((candidate) => candidate === requested) ?? null;
}

// The address bar does not change while the page is open, so there is nothing to listen to.
function subscribeToNothing() {
  return () => undefined;
}

GameCatalog.displayName = 'GameCatalog';

export default GameCatalog;
