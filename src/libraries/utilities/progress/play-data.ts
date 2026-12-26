import type { GameRecord } from '@/libraries/hooks/progress/use-record';

import { type GameMeta, GAMES } from '@/libraries/constants/games';
import { readStoredText, STORED_TEXT_EVENT } from '@/libraries/utilities/browser/stored-text';
import { isObject } from '@/libraries/utilities/data/type-guards';

import { canHaveStars, countStars, parseStars, STARS_KEY } from './stars';

/** Everything the site keeps on a device starts with this. */
const KEY_PREFIX = 'bentolino:';
const FORMAT_VERSION = 1;

export type ImportResult = { entryCount: number; ok: true } | { ok: false };

export interface PlayedGame {
  game: GameMeta;
  played: number;
  record: GameRecord;
}

interface PlayDataCopy {
  app: 'bentolino';
  entries: Record<string, string>;
  savedAt: string;
  version: number;
}

const ownKeys = (): string[] => {
  try {
    return Object.keys(window.localStorage).filter((key) => key.startsWith(KEY_PREFIX));
  } catch {
    return [];
  }
};

export function deletePlayData() {
  for (const key of ownKeys()) window.localStorage.removeItem(key);
  window.dispatchEvent(new Event(STORED_TEXT_EVENT));
}

/** All results and choices as one text, to be kept as a file. */
export function exportPlayData(now: Date = new Date()): string {
  const copy: PlayDataCopy = {
    app: 'bentolino',
    entries: Object.fromEntries(
      ownKeys().map((key) => [key, window.localStorage.getItem(key) ?? ''])
    ),
    savedAt: now.toISOString(),
    version: FORMAT_VERSION,
  };

  return JSON.stringify(copy, null, 2);
}

/**
 * Puts a copy back. The file comes from outside, so only texts under the site's own keys are taken.
 * What is on the device under the same keys is replaced, and the rest stays.
 */
export function importPlayData(text: string): ImportResult {
  let copy: unknown;

  try {
    copy = JSON.parse(text);
  } catch {
    return { ok: false };
  }

  if (!isObject(copy) || copy.app !== 'bentolino' || !isObject(copy.entries)) return { ok: false };

  const entries = Object.entries(copy.entries).filter(
    (entry): entry is [string, string] =>
      entry[0].startsWith(KEY_PREFIX) && typeof entry[1] === 'string'
  );

  try {
    for (const [key, value] of entries) window.localStorage.setItem(key, value);
  } catch {
    return { ok: false };
  }

  window.dispatchEvent(new Event(STORED_TEXT_EVENT));

  return { entryCount: entries.length, ok: true };
}

/** Every game with a finished match on this device, the most played first. */
export function readPlayedGames(): PlayedGame[] {
  return GAMES.map((game) => {
    let text: null | string = null;

    try {
      text = window.localStorage.getItem(`${KEY_PREFIX}record:${game.slug}`);
    } catch {
      // Storage is blocked: nothing was kept.
    }

    const record = parseRecord(text);

    return { game, played: record.win + record.lose + record.draw, record };
  })
    .filter((entry) => entry.played > 0)
    .toSorted((first, second) => second.played - first.played);
}

/** All stars on this device. */
export function readStarCount(): number {
  const stars = parseStars(readStoredText(STARS_KEY));

  return readPlayedGames()
    .filter(({ game }) => canHaveStars(game))
    .reduce((sum, { game, record }) => sum + countStars(stars[game.slug], record.win), 0);
}

function parseRecord(text: null | string): GameRecord {
  try {
    const parsed: unknown = JSON.parse(text ?? 'null');
    if (!isObject(parsed)) return { draw: 0, lose: 0, win: 0 };

    return {
      draw: Number(parsed.draw) || 0,
      lose: Number(parsed.lose) || 0,
      win: Number(parsed.win) || 0,
    };
  } catch {
    return { draw: 0, lose: 0, win: 0 };
  }
}
