import { STORED_TEXT_EVENT } from '@/libraries/utilities/browser/stored-text';

import { hasUnsavedEntries, type SaveStore, syncPlayData } from './play-data-sync';

/** Whether the results of this device are in the account. */
export type SavingState = 'saved' | 'saving' | 'waiting';

/** A finished game writes a few things one after another. They go together. */
const PAUSE_MILLISECONDS = 3000;
/** Coming back to the page asks for news from other devices, but not at every change of tab. */
const FRESH_MILLISECONDS = 60_000;
/** Two tabs of one browser share what is on the device, so they take turns. */
const LOCK_NAME = 'bentolino-sync';

let keeper: null | { save: () => Promise<boolean>; stop: () => void } = null;
let savingState: SavingState = 'saving';
const listeners = new Set<() => void>();

export const readSavingState = (): SavingState => savingState;

export function subscribeToSaving(listener: () => void) {
  listeners.add(listener);

  return () => void listeners.delete(listener);
}

function setSavingState(next: SavingState) {
  if (next === savingState) return;
  savingState = next;
  listeners.forEach((listener) => listener());
}

const takeTurn = (work: () => Promise<void>): Promise<void> =>
  'locks' in navigator ? navigator.locks.request(LOCK_NAME, work) : work();

/** Keeps the results of this device and of the account the same, for as long as somebody is signed in. */
export function startKeeping(userId: string, store: SaveStore) {
  stopKeeping();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let savedAt = 0;
  let running: null | Promise<boolean> = null;
  let isStopped = false;

  const saveOnce = async (): Promise<boolean> => {
    setSavingState('saving');

    try {
      await takeTurn(async () => {
        if (!isStopped) await syncPlayData(userId, store);
      });

      savedAt = Date.now();
      if (!isStopped) setSavingState('saved');

      return true;
    } catch {
      // Offline, most likely. It goes on with the next result, or when the connection is back.
      if (!isStopped) setSavingState('waiting');

      return false;
    }
  };

  const save = async (): Promise<boolean> => {
    clearTimeout(timer);
    // What is running may have begun before the last result.
    if (running) await running;

    running ??= saveOnce().finally(() => {
      running = null;
    });

    return running;
  };

  const saveSoon = () => {
    if (!hasUnsavedEntries()) return;
    clearTimeout(timer);
    timer = setTimeout(() => void save(), PAUSE_MILLISECONDS);
  };

  const saveWhenSeen = () => {
    const isOld = Date.now() - savedAt > FRESH_MILLISECONDS;
    if (document.visibilityState === 'hidden' ? hasUnsavedEntries() : isOld) void save();
  };

  const saveOnline = () => void save();

  window.addEventListener(STORED_TEXT_EVENT, saveSoon);
  window.addEventListener('online', saveOnline);
  document.addEventListener('visibilitychange', saveWhenSeen);

  keeper = {
    save,
    stop: () => {
      isStopped = true;
      clearTimeout(timer);
      window.removeEventListener(STORED_TEXT_EVENT, saveSoon);
      window.removeEventListener('online', saveOnline);
      document.removeEventListener('visibilitychange', saveWhenSeen);
    },
  };

  void save();
}

/** Nothing can be saved before the service answers. */
export const showWaiting = () => setSavingState('waiting');

export function stopKeeping() {
  keeper?.stop();
  keeper = null;
}

/** Saves at once. False when that did not work, or when nobody is signed in. */
export const saveResultsNow = async (): Promise<boolean> => (await keeper?.save()) ?? false;
