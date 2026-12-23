/** The folder the site is in, such as `/parlor-games`. Empty at the top of a domain. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Where the site is, without its folder. The deploy workflow sets the real one. */
export const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_ORIGIN || 'http://localhost:3000';

/** The full address of a page, for a path such as `games/nim/`. */
export const addressOf = (path: string): string => `${SITE_ORIGIN}${BASE_PATH}/${path}`;

/** Tells search engines which address a page is known by, whatever is behind a `?`. */
export const canonicalFor = (path: string) => ({ canonical: addressOf(path) });
