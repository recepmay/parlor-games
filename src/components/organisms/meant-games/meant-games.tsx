'use client';

import { useMemo, useSyncExternalStore } from 'react';

import GameLinks from '@/components/molecules/game-links/game-links';
import { GAMES } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { closestGames } from '@/libraries/utilities/catalog/game-search';

import styles from './meant-games.module.scss';

const MOST_GAMES = 3;

const subscribeToNothing = () => () => undefined;

/** The last part of the address, where the name of a game stands. */
const readLastPart = () => window.location.pathname.split('/').findLast(Boolean) ?? '';

/** On a page that does not exist: the games whose name looks like the address. Mostly nothing. */
function MeantGames() {
  const { maybe, t } = useT();
  const typed = useSyncExternalStore(subscribeToNothing, readLastPart, () => '');

  const games = useMemo(
    () =>
      closestGames(
        GAMES.map((game) => ({
          aka: maybe(`games.${game.slug}.aka`),
          game,
          title: t(`games.${game.slug}.title`),
        })),
        typed,
        MOST_GAMES
      ).map(({ game }) => game),
    [maybe, t, typed]
  );

  if (games.length === 0) return null;

  return (
    <div className={styles.root}>
      <p className={styles.heading}>{t('finder.closest')}</p>

      <div className={styles.list}>
        <GameLinks games={games} />
      </div>
    </div>
  );
}

MeantGames.displayName = 'MeantGames';

export default MeantGames;
