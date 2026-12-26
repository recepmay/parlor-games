import { STATISTICS_CODE } from '@/libraries/constants/statistics';

import { readStoredText, writeStoredText } from './stored-text';

/**
 * Counts visits without cookies, without a script of somebody else and without anything that tells
 * who a visitor is. Names, room codes and scores sit behind the `?` of an address, so that part is
 * never sent. See `instructions/11-legal.md` before sending anything more.
 */
export const STATISTICS_KEY = 'bentolino:statistics';
const SWITCHED_OFF = 'off';

const OWN_COMPUTER = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/;

/** Whether the site has statistics at all, so whether there is something to tell and to choose. */
export const hasStatistics = STATISTICS_CODE !== '';

/** Whether the browser itself asks sites not to follow its owner. That counts as a no. */
export function doesBrowserRefuse(): boolean {
  const { doNotTrack, globalPrivacyControl } = navigator as Navigator & {
    globalPrivacyControl?: boolean;
  };

  return doNotTrack === '1' || globalPrivacyControl === true;
}

export const areStatisticsOn = (): boolean =>
  !doesBrowserRefuse() && readStoredText(STATISTICS_KEY) !== SWITCHED_OFF;

export const switchStatistics = (isOn: boolean) =>
  writeStoredText(STATISTICS_KEY, isOn ? '' : SWITCHED_OFF);

/** Counts that a game was played to its end. */
export const countFinishedGame = (gameSlug: string) =>
  send({ e: 'true', p: `finished/${gameSlug}` });

/** Counts that a page was opened. `referrer` is only kept as the name of another site. */
export function countPage(path: string, referrer: string = '') {
  const address: Record<string, string> = { p: path, s: String(window.screen.width) };
  const site = otherSiteOf(referrer);
  if (site) address.r = site;
  send(address);
}

function otherSiteOf(referrer: string): null | string {
  if (!URL.canParse(referrer)) return null;
  const { host, origin } = new URL(referrer);

  return host && host !== window.location.host ? origin : null;
}

function send(values: Record<string, string>) {
  if (!hasStatistics || !areStatisticsOn() || OWN_COMPUTER.test(window.location.hostname)) return;
  // The last value keeps the browser from answering out of its own memory.
  const query = new URLSearchParams({ ...values, rnd: Math.random().toString(36).slice(2, 8) });

  void fetch(`https://${STATISTICS_CODE}.goatcounter.com/count?${query}`, {
    credentials: 'omit',
    keepalive: true,
    mode: 'no-cors',
    referrerPolicy: 'no-referrer',
  }).catch(() => {
    // Offline, or stopped by a content blocker. Nobody has to notice.
  });
}
