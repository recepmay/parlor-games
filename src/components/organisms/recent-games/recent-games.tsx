'use client';

import Link from 'next/link';
import { useId, useMemo } from 'react';

import Icon from '@/components/atoms/icon/icon';
import { getGame } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useBrowserValue } from '@/libraries/hooks/browser/use-browser-value';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { suggestGames } from '@/libraries/utilities/catalog/suggested-games';
import { FAVOURITES_KEY, parseFavourites } from '@/libraries/utilities/progress/favourite-games';
import { readPlayedGames, readStarCount } from '@/libraries/utilities/progress/play-data';
import {
  GAMES_FOR_SUGGESTIONS,
  parseRecentGames,
  readRecentSnapshot,
} from '@/libraries/utilities/progress/recent-games';
import { readSavedSlugs } from '@/libraries/utilities/progress/saved-run';
import { STAR_TOTAL, STARS_KEY } from '@/libraries/utilities/progress/stars';

import styles from './recent-games.module.scss';

/** A quiet row of the games that can be gone on with, then the favourites and those opened last. Shows nothing on a first visit. */
function RecentGames() {
  const { t } = useT();
  const headingId = useId();
  const suggestionsId = useId();
  // The list only changes on game pages, so there is no need to listen for changes here.
  const snapshot = useBrowserValue(readRecentSnapshot, '');
  const savedSlugs = useBrowserValue(readSavedSlugs, '');
  const favouritesText = useStoredText(FAVOURITES_KEY);
  const favourites = useMemo(() => parseFavourites(favouritesText), [favouritesText]);

  const unfinished = useMemo(
    () => savedSlugs.split(' ').flatMap((slug) => getGame(slug) ?? []),
    [savedSlugs]
  );

  const games = useMemo(
    () => [...new Set([...unfinished, ...favourites, ...parseRecentGames(snapshot)])],
    [favourites, snapshot, unfinished]
  );

  const starsText = useStoredText(STARS_KEY);

  // Read again whenever a star was added, for example in another tab.
  const starCount = useMemo(
    () => (snapshot || starsText ? readStarCount() : 0),
    [snapshot, starsText]
  );

  const suggestions = useMemo(() => {
    const recentSlugs = parseRecentGames(snapshot).map(({ slug }) => slug);
    if (recentSlugs.length < GAMES_FOR_SUGGESTIONS) return [];

    return suggestGames(recentSlugs, [
      ...recentSlugs,
      ...games.map(({ slug }) => slug),
      ...readPlayedGames().map(({ game }) => game.slug),
    ]).flatMap((slug) => getGame(slug) ?? []);
  }, [games, snapshot]);

  // The empty box holds the space for the row on a page that was marked by `RECENT_GAMES_SCRIPT`.
  if (games.length === 0) return <div className={styles.space} />;

  return (
    <div className={styles.rows}>
      <section aria-labelledby={headingId} className={styles.root}>
        <h2 className={styles.heading} id={headingId}>
          {t('home.recentHeading')}
        </h2>

        <ul className={styles.list}>
          {games.map((game) => (
            <li key={game.slug}>
              <Link className={styles.link} href={`/games/${game.slug}`}>
                <Icon name={game.icon} size={18} />

                <span>{t(`games.${game.slug}.title`)}</span>

                {unfinished.includes(game) && (
                  <span className={styles.unfinished}>{t('home.unfinished')}</span>
                )}

                {favourites.includes(game) && (
                  <>
                    <Icon className={styles.favourite} name="favourite" size={14} />

                    <span className="visuallyHidden">{t('game.favourite')}</span>
                  </>
                )}
              </Link>
            </li>
          ))}
        </ul>

        {starCount > 0 && (
          <Link className={styles.stars} href="/results/">
            <Icon className={styles.star} name="pic-star" size={16} />

            <span>{t('stars.total', { count: starCount, total: STAR_TOTAL })}</span>
          </Link>
        )}
      </section>

      {suggestions.length > 0 && (
        <section aria-labelledby={suggestionsId} className={styles.root}>
          <h2 className={styles.heading} id={suggestionsId}>
            {t('home.suggestionsHeading')}
          </h2>

          <ul className={styles.list}>
            {suggestions.map((game) => (
              <li key={game.slug}>
                <Link className={styles.link} href={`/games/${game.slug}`}>
                  <Icon name={game.icon} size={18} />

                  <span>{t(`games.${game.slug}.title`)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

RecentGames.displayName = 'RecentGames';

export default RecentGames;
