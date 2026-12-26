import { type GameMeta, type GameSlug, getGame } from '@/libraries/constants/games';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';

export const FAVOURITES_KEY = 'bentolino:favourites';

/** The favourite games in the order they were chosen. Games that no longer exist are left out. */
export function parseFavourites(snapshot: string): GameMeta[] {
  try {
    const parsed: unknown = JSON.parse(snapshot || '[]');
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((slug: unknown) => (typeof slug === 'string' ? getGame(slug) : undefined))
      .filter((game) => game !== undefined);
  } catch {
    return [];
  }
}

export const readFavouritesSnapshot = (): string => readStoredText(FAVOURITES_KEY);

export function toggleFavourite(slug: GameSlug) {
  const slugs = parseFavourites(readFavouritesSnapshot()).map((game) => game.slug);
  const next = slugs.includes(slug) ? slugs.filter((other) => other !== slug) : [...slugs, slug];
  writeStoredText(FAVOURITES_KEY, JSON.stringify(next));
}
