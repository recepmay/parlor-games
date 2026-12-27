'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type KeyboardEvent, useState } from 'react';

import Text from '@/components/atoms/text/text';
import GameLinks from '@/components/molecules/game-links/game-links';
import { GAMES } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/browser/focus';
import { closestGames, findGames } from '@/libraries/utilities/catalog/game-search';
import { parseRecentGames, readRecentSnapshot } from '@/libraries/utilities/progress/recent-games';

import styles from '../game-finder.module.scss';

/** More would not be looked at. The catalog has them all. */
const MOST_RESULTS = 8;
const MOST_GUESSES = 3;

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

  const searchable = isSearching
    ? GAMES.map((game) => ({
        aka: maybe(`games.${game.slug}.aka`),
        categoryLabel: t(`categories.${game.category}`),
        game,
        modes: game.modes,
        tagline: t(`games.${game.slug}.tagline`),
        title: t(`games.${game.slug}.title`),
      }))
    : [];

  const found = findGames(searchable, query).map(({ game }) => game);

  // With a typing mistake nothing fits, but it is mostly clear what was meant.
  const closest =
    isSearching && found.length === 0
      ? closestGames(searchable, query, MOST_GUESSES).map(({ game }) => game)
      : [];

  const shown = !isSearching ? recent : found.length > 0 ? found : closest;

  const countLine = () => {
    if (!isSearching) return recent.length > 0 && t('finder.recent');
    if (found.length > 0) return t('finder.results', { count: found.length });

    return t(closest.length > 0 ? 'finder.closest' : 'finder.none');
  };

  const openFirst = (event: FormEvent) => {
    event.preventDefault();
    const [first] = shown;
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
        {countLine()}
      </p>

      <GameLinks games={shown.slice(0, MOST_RESULTS)} onLeave={onLeave} />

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
