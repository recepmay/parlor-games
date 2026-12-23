'use client';

import Link from 'next/link';
import { useId, useMemo, useSyncExternalStore } from 'react';

import Icon from '@/components/atoms/icon/icon';
import { useT } from '@/libraries/contexts/i18n-context';
import { parseRecentGames, readRecentSnapshot } from '@/libraries/utilities/recent-games';

import styles from './recent-games.module.scss';

/** A quiet row of the games opened last on this device. Shows nothing on a first visit. */
function RecentGames() {
  const { t } = useT();
  const headingId = useId();
  const snapshot = useSyncExternalStore(subscribeToNothing, readRecentSnapshot, () => '');
  const games = useMemo(() => parseRecentGames(snapshot), [snapshot]);

  if (games.length === 0) return null;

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
