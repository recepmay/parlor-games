'use client';

import { useSyncExternalStore } from 'react';

import { readStoredText, STORED_TEXT_EVENT } from '@/libraries/utilities/browser/stored-text';

const subscribe = (notify: () => void) => {
  window.addEventListener(STORED_TEXT_EVENT, notify);
  window.addEventListener('storage', notify);

  return () => {
    window.removeEventListener(STORED_TEXT_EVENT, notify);
    window.removeEventListener('storage', notify);
  };
};

/** What is kept on this device under a key, kept up to date. Empty while the page is being built. */
export const useStoredText = (key: string): string =>
  useSyncExternalStore(
    subscribe,
    () => readStoredText(key),
    () => ''
  );

let changeCount = 0;

const subscribeToChanges = (notify: () => void) =>
  subscribe(() => {
    changeCount += 1;
    notify();
  });

/**
 * Goes up whenever anything that is kept on this device changes, for a component that reads many keys
 * at once. Results can also arrive from the account while a page is open.
 */
export const useStoredChanges = (): number =>
  useSyncExternalStore(
    subscribeToChanges,
    () => changeCount,
    () => 0
  );
