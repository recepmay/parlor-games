import { BASE_PATH } from '@/libraries/constants/site-address';

/** The pages around an account. Nobody wants to go back to one of these. */
export const ACCOUNT_PATHS = [
  '/sign-in/',
  '/sign-up/',
  '/forgot-password/',
  '/new-password/',
  '/auth/',
  '/profile/',
];

const PLACE_KEY = 'bentolino-return';
const SITE = 'https://site.invalid';
let lastPlace: null | string = null;

/** Kept in the tab, because Google and the emails lead away from the site and back. */
export function keepReturnPlace() {
  if (lastPlace === null) return;

  try {
    sessionStorage.setItem(PLACE_KEY, lastPlace);
  } catch {
    // Storage is blocked. Then the profile is shown.
  }
}

/** Called on every page. Only the page somebody comes from is of interest, and only when they sign in. */
export function noticePlace() {
  const { hash, pathname, search } = window.location;
  const path = pathname.slice(BASE_PATH.length) || '/';
  if (ACCOUNT_PATHS.includes(path.endsWith('/') ? path : `${path}/`)) return;
  lastPlace = `${path}${search}${hash}`;

  try {
    sessionStorage.removeItem(PLACE_KEY);
  } catch {
    // Storage is blocked, so nothing was kept.
  }
}

/** Where somebody was before they signed in, or their profile. Never a page of another site. */
export function readReturnPlace(): string {
  try {
    const place = sessionStorage.getItem(PLACE_KEY);

    if (place?.startsWith('/')) {
      const { hash, origin, pathname, search } = new URL(place, SITE);
      if (origin === SITE) return `${pathname}${search}${hash}`;
    }
  } catch {
    // Storage is blocked, or this is no address.
  }

  return '/profile/';
}
