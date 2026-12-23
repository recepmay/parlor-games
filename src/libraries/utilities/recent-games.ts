import { type GameMeta, getGame } from '@/libraries/constants/games';

const STORAGE_KEY = 'parlor:recent-games';

/**
 * Runs while the page is still being read, before anything is drawn. It marks the page when there is
 * a list of recent games, so that their row has its space from the start and nothing moves later.
 */
export const RECENT_GAMES_SCRIPT = `try{if(localStorage.getItem('${STORAGE_KEY}'))document.documentElement.dataset.recentGames=''}catch{}`;

/** One row on a desktop screen. */
export const MAX_RECENT_GAMES = 5;

/** The games opened last, newest first. Games that no longer exist are left out. */
export function parseRecentGames(snapshot: string): GameMeta[] {
  if (snapshot === '') return [];
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((slug: unknown) => (typeof slug === 'string' ? getGame(slug) : undefined))
      .filter((game) => game !== undefined)
      .slice(0, MAX_RECENT_GAMES);
  } catch {
    return [];
  }
}

/** The stored list as it is, for a store that compares snapshots by value. */
export function readRecentSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function rememberRecentGame(slug: string) {
  const earlierSlugs = parseRecentGames(readRecentSnapshot())
    .map((game) => game.slug as string)
    .filter((earlierSlug) => earlierSlug !== slug);
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([slug, ...earlierSlugs].slice(0, MAX_RECENT_GAMES))
    );
  } catch {
    // Private mode: there is no list of recent games.
  }
}
