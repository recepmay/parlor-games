import type { Level, PlayMode, RunProgress } from '@/types/game';

import { type GameSlug, isGameSlug } from '@/libraries/constants/games';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { isObject } from '@/libraries/utilities/data/type-guards';

const KEY_PREFIX = 'bentolino:saved:';

/** To be raised when a game starts to keep its position in another way: older ones are then left alone. */
const FORMAT_VERSION = 1;

/** How a run is played. A position of one level or mode says nothing about another. */
export interface RunTerms {
  level: Level;
  mode: PlayMode;
  slug: GameSlug;
}

const keyFor = (slug: GameSlug) => `${KEY_PREFIX}${slug}`;

export const forgetSavedRun = (slug: GameSlug) => {
  if (readStoredText(keyFor(slug)) !== '') writeStoredText(keyFor(slug), '');
};

/** The games with a run that can be gone on with, one after another in one text. */
export function readSavedSlugs(): string {
  try {
    return Object.keys(window.localStorage)
      .filter((key) => key.startsWith(KEY_PREFIX) && window.localStorage.getItem(key) !== '')
      .map((key) => key.slice(KEY_PREFIX.length))
      .filter(isGameSlug)
      .toSorted()
      .join(' ');
  } catch {
    return '';
  }
}

/** The place where the unfinished run of a game is kept. There is one for every game. */
export const savedRunOf = ({ level, mode, slug }: RunTerms): RunProgress => ({
  read: () => {
    try {
      const saved: unknown = JSON.parse(readStoredText(keyFor(slug)));

      const isSameRun =
        isObject(saved) &&
        saved.version === FORMAT_VERSION &&
        saved.level === level &&
        saved.mode === mode;

      return isSameRun && typeof saved.position === 'string' ? saved.position : '';
    } catch {
      return '';
    }
  },
  write: (position) =>
    writeStoredText(
      keyFor(slug),
      JSON.stringify({ level, mode, position, version: FORMAT_VERSION })
    ),
});
