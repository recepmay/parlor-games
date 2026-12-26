import type { PlayMode } from '@/types/game';

import { CATEGORIES, type Category } from '@/libraries/constants/games';

export const MODE_FILTERS: readonly PlayMode[] = ['solo', 'cpu', 'local', 'party', 'online'];

export interface CatalogFilters {
  category: 'all' | Category;
  mode: 'all' | PlayMode;
  /** What was typed into the search field. */
  text: string;
}

export const NO_FILTERS: CatalogFilters = { category: 'all', mode: 'all', text: '' };

/**
 * The filters as the end of an address, so that they are still there after playing a game and going
 * back. Empty when nothing is filtered.
 */
export function catalogQueryFor({ category, mode, text }: CatalogFilters): string {
  const query = new URLSearchParams();
  if (category !== 'all') query.set('category', category);
  if (mode !== 'all') query.set('mode', mode);
  if (text.trim() !== '') query.set('search', text);
  const written = query.toString();

  return written === '' ? '' : `?${written}`;
}

/** Reads them back. Anybody can write an address, so only what exists is taken. */
export function readCatalogFilters(search: string): CatalogFilters {
  const query = new URLSearchParams(search);

  return {
    category: CATEGORIES.find((category) => category === query.get('category')) ?? 'all',
    mode: MODE_FILTERS.find((mode) => mode === query.get('mode')) ?? 'all',
    text: query.get('search') ?? '',
  };
}
