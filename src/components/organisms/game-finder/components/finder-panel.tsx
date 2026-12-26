'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type KeyboardEvent, useState } from 'react';

import Icon from '@/components/atoms/icon/icon';
import Text from '@/components/atoms/text/text';
import { GAMES } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { findGames } from '@/libraries/utilities/catalog/game-search';
import { parseRecentGames, readRecentSnapshot } from '@/libraries/utilities/progress/recent-games';

import styles from '../game-finder.module.scss';

/** More would not be looked at. The catalog has them all. */
const MOST_RESULTS = 8;

export interface FinderPanelProps {
  /** A game was chosen, so the panel can go. */
  onLeave: () => void;
}

/** Type a few letters and open the game. Before that, the games that were played last. */
function FinderPanel({ onLeave }: FinderPanelProps) {
  const { maybe, t } = useT();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [recent] = useState(() => parseRecentGames(readRecentSnapshot()));
  const isSearching = query.trim() !== '';

  const found = isSearching
    ? findGames(
        GAMES.map((game) => ({
          aka: maybe(`games.${game.slug}.aka`),
          categoryLabel: t(`categories.${game.category}`),
          game,
          modes: game.modes,
          tagline: t(`games.${game.slug}.tagline`),
          title: t(`games.${game.slug}.title`),
        })),
        query
      ).map(({ game }) => game)
    : recent;

  const openFirst = (event: FormEvent) => {
    event.preventDefault();
    const [first] = found;
    if (!isSearching || !first) return;
    onLeave();
    router.push(`/games/${first.slug}/`);
  };

  // The game behind the panel must not move along with what is pressed here.
  const keepKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' && !event.ctrlKey && !event.metaKey) event.stopPropagation();
  };

  return (
    <div className={styles.panel} onKeyDown={keepKey} onKeyUp={keepKey} role="presentation">
      <form onSubmit={openFirst} role="search">
        <input
          aria-label={t('finder.label')}
          autoComplete="off"
          className={styles.input}
          enterKeyHint="go"
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('finder.placeholder')}
          ref={focusOnMount}
          type="search"
          value={query}
        />
      </form>

      <p className={styles.count} role="status">
        {isSearching
          ? found.length === 0
            ? t('finder.none')
            : t('finder.results', { count: found.length })
          : recent.length > 0 && t('finder.recent')}
      </p>

      <ul className={styles.list}>
        {found.slice(0, MOST_RESULTS).map((game) => (
          <li key={game.slug}>
            <Link className={styles.link} href={`/games/${game.slug}`} onClick={onLeave}>
              <Icon name={game.icon} size={20} />

              <span className={styles.title}>{t(`games.${game.slug}.title`)}</span>

              <span className={styles.category}>{t(`categories.${game.category}`)}</span>
            </Link>
          </li>
        ))}
      </ul>

      <Text size="sm">
        <Link href="/#games" onClick={onLeave}>
          {t('finder.all')}
        </Link>
      </Text>
    </div>
  );
}

FinderPanel.displayName = 'FinderPanel';

export default FinderPanel;
