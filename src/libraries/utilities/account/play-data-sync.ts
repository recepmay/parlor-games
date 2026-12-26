import { STORED_TEXT_EVENT } from '@/libraries/utilities/browser/stored-text';
import { isObject, isText } from '@/libraries/utilities/data/type-guards';

import { type Entries, isSyncedKey, mergeEntries } from './merge-play-data';

/** What this device and the account last agreed on. */
export const SYNC_BASE_KEY = 'bentolino-sync';

/** Another device can be busy at the same moment. More often than this in a row is no coincidence. */
const MOST_TRIES = 5;

export interface SavedEntries {
  entries: Entries;
  revision: number;
}

/** Where the results of the account are. Both throw when it cannot be reached. */
export interface SaveStore {
  read: () => Promise<null | SavedEntries>;
  /**
   * Saves, but only when nobody else has since `revision`. That is null when nothing was saved yet.
   * False means that somebody was faster.
   */
  write: (entries: Entries, revision: null | number) => Promise<boolean>;
}

interface SyncBase extends SavedEntries {
  userId: string;
}

const onlyTexts = (value: unknown): Entries =>
  Object.fromEntries(
    Object.entries(isObject(value) ? value : {}).filter(
      (entry): entry is [string, string] => isSyncedKey(entry[0]) && isText(entry[1])
    )
  );

/** Everything on this device that belongs to the person. */
export const readDeviceEntries = (): Entries => onlyTexts({ ...window.localStorage });

function readBase(): null | SyncBase {
  try {
    const base: unknown = JSON.parse(window.localStorage.getItem(SYNC_BASE_KEY) ?? 'null');
    if (!isObject(base) || !isText(base.userId) || !Number.isInteger(base.revision)) return null;

    return {
      entries: onlyTexts(base.entries),
      revision: Number(base.revision),
      userId: base.userId,
    };
  } catch {
    return null;
  }
}

const writeBase = (base: SyncBase) =>
  window.localStorage.setItem(SYNC_BASE_KEY, JSON.stringify(base));

export const forgetSyncBase = () => window.localStorage.removeItem(SYNC_BASE_KEY);

const areSame = (first: Entries, second: Entries): boolean =>
  Object.keys(first).length === Object.keys(second).length &&
  Object.entries(first).every(([key, text]) => second[key] === text);

/** Whether something on this device is not in the account yet. */
export function hasUnsavedEntries(): boolean {
  return !areSame(readDeviceEntries(), readBase()?.entries ?? {});
}

/** Takes the results of the person off this device, for whoever uses it next. */
export function removeDeviceEntries() {
  forgetSyncBase();
  writeDeviceEntries(readDeviceEntries(), {});
}

/** Brings the device and the account to the same state. Throws when the account cannot be reached. */
export async function syncPlayData(userId: string, store: SaveStore): Promise<void> {
  // What is here belongs to somebody else, whose session ended. Theirs is in their own account.
  const owner = readBase()?.userId;
  if (owner !== undefined && owner !== userId) removeDeviceEntries();

  for (let count = 0; count < MOST_TRIES; count += 1) {
    const saved = await store.read();
    const theirs = onlyTexts(saved?.entries);
    const mine = readDeviceEntries();
    const merged = mergeEntries(saved ? (readBase()?.entries ?? null) : null, mine, theirs);
    writeDeviceEntries(mine, merged);

    if (saved) {
      // From here on the device is ahead of the account by what it adds, whatever happens next.
      writeBase({ entries: theirs, revision: saved.revision, userId });
      if (areSame(merged, theirs)) return;
    }

    if (await store.write(merged, saved?.revision ?? null)) {
      writeBase({ entries: merged, revision: (saved?.revision ?? 0) + 1, userId });

      return;
    }
  }

  throw new Error('The results were changed on another device again and again.');
}

function setText(key: string, text: string | undefined) {
  if (text === undefined) window.localStorage.removeItem(key);
  else window.localStorage.setItem(key, text);
}

function writeDeviceEntries(earlier: Entries, next: Entries) {
  if (areSame(earlier, next)) return;

  const keys = [...new Set([...Object.keys(earlier), ...Object.keys(next)])].filter(
    (key) => earlier[key] !== next[key]
  );

  try {
    for (const key of keys) setText(key, next[key]);
  } catch (error) {
    // The disk is full. Half of it would be counted twice the next time.
    for (const key of keys) window.localStorage.removeItem(key);
    for (const key of keys) setText(key, earlier[key]);
    throw error;
  }

  window.dispatchEvent(new Event(STORED_TEXT_EVENT));
}
