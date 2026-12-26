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
