'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import Icon from '@/components/atoms/icon/icon';
import Select from '@/components/atoms/select/select';
import Button from '@/components/molecules/button/button';
import CategoryFilter from '@/components/molecules/category-filter/category-filter';
import GameGrid from '@/components/organisms/game-grid/game-grid';
import { type GameSlug, getGame } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBrowserValue } from '@/libraries/hooks/browser/use-browser-value';
import {
  type CatalogFilters,
  catalogQueryFor,
  MODE_FILTERS,
  NO_FILTERS,
  readCatalogFilters,
} from '@/libraries/utilities/catalog/catalog-filters';
import { matchesSearch } from '@/libraries/utilities/catalog/game-search';

import styles from './game-catalog.module.scss';

/** Browsers refuse an address that changes with every key press. */
const ADDRESS_DELAY_MILLISECONDS = 250;

export interface GameCatalogProps {
  /**
   * Every game, in the order to show them. Working out that order takes a noticeable while, so it is
   * done once when the site is built, see `orderForCatalog`.
   */
  slugs: readonly GameSlug[];
}

function GameCatalog({ slugs }: GameCatalogProps) {
  const { maybe, t } = useT();
  // The address can bring filters: from the category tag of a game, or from an earlier look at this
  // page. They hold until the visitor changes one.
  const address = useBrowserValue(readAddress, '');
  const requestedFilters = useMemo(() => readCatalogFilters(address), [address]);
  const [chosenFilters, setChosenFilters] = useState<CatalogFilters | null>(null);
  /** Puts the filters in the address now. Set for as long as they are not there yet. */
  const unsavedAddress = useRef<(() => void) | null>(null);
  const filters = chosenFilters ?? requestedFilters;
  const { category: filter, mode: modeFilter, text: search } = filters;
  const change = (changes: Partial<CatalogFilters>) => setChosenFilters({ ...filters, ...changes });

  // Kept in the address, so that going back from a game leads to the same list.
  useEffect(() => {
    if (!chosenFilters) return;

    const timer = setTimeout(() => keepInAddress(), ADDRESS_DELAY_MILLISECONDS);

    const keepInAddress = () => {
      clearTimeout(timer);
      unsavedAddress.current = null;
      const { hash, pathname } = window.location;
      window.history.replaceState(null, '', `${pathname}${catalogQueryFor(chosenFilters)}${hash}`);
    };

    unsavedAddress.current = keepInAddress;

    return () => clearTimeout(timer);
  }, [chosenFilters]);

  // Somebody can open a game before that. Changing the address after it would stop the game from opening.
  const saveAddress = () => unsavedAddress.current?.();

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
  const clearFilters = () => setChosenFilters(NO_FILTERS);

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
              onChange={(event) => change({ text: event.target.value })}
              placeholder={t('home.searchPlaceholder')}
              type="search"
              value={search}
            />
          </div>

          <div className={styles.mode}>
            <Select
              label={t('home.modeFilterLabel')}
              labelHidden
              onChange={(mode) => change({ mode })}
              options={[
                { label: t('home.filterAnyMode'), value: 'all' },
                ...MODE_FILTERS.map((mode) => ({ label: t(`modes.${mode}`), value: mode })),
              ]}
              value={modeFilter}
            />
          </div>
        </div>

        <div className={styles.filterRow}>
          <CategoryFilter
            label={t('home.filterLabel')}
            onChange={(category) => change({ category })}
            value={filter}
          />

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

      <div onClickCapture={saveAddress}>
        <GameGrid games={visible} />
      </div>
    </section>
  );
}

const readAddress = () => window.location.search;

GameCatalog.displayName = 'GameCatalog';

export default GameCatalog;
