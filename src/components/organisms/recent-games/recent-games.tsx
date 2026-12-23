'use client';

import Link from 'next/link';
import { useId, useMemo, useSyncExternalStore } from 'react';

import Icon from '@/components/atoms/icon/icon';
import { useT } from '@/libraries/contexts/i18n-context';
import { useStoredText } from '@/libraries/hooks/use-stored-text';
import { FAVOURITES_KEY, parseFavourites } from '@/libraries/utilities/favourite-games';
import { parseRecentGames, readRecentSnapshot } from '@/libraries/utilities/recent-games';

import styles from './recent-games.module.scss';

/** A quiet row of the favourite games and then those opened last. Shows nothing on a first visit. */
function RecentGames() {
  const { t } = useT();
  const headingId = useId();
  const snapshot = useSyncExternalStore(subscribeToNothing, readRecentSnapshot, () => '');
  const favouritesText = useStoredText(FAVOURITES_KEY);
  const favourites = useMemo(() => parseFavourites(favouritesText), [favouritesText]);
  const games = useMemo(
    () => [
      ...favourites,
      ...parseRecentGames(snapshot).filter((game) => !favourites.includes(game)),
    ],
    [favourites, snapshot]
  );

  // The empty box holds the space for the row on a page that was marked by `RECENT_GAMES_SCRIPT`.
  if (games.length === 0) return <div className={styles.space} />;

  return (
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
    </section>
  );
}

// The list only changes on game pages, so there is nothing to listen to here.
function subscribeToNothing() {
  return () => undefined;
}

RecentGames.displayName = 'RecentGames';

export default RecentGames;
