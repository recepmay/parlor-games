'use client';

import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => undefined;

/**
 * Something only the browser knows, such as the address of the page. The pages are built ahead of
 * time, so the HTML and the first render get `whileBuilding`, and the real value follows right
 * after. It is for values that do not change by themselves while the component is on the page.
 */
export const useBrowserValue = <Value extends boolean | number | string>(
  read: () => Value,
  whileBuilding: Value
): Value => useSyncExternalStore(subscribeToNothing, read, () => whileBuilding);

const isInBrowser = (): boolean => true;

/** False in the HTML that was built ahead of time, true once the page runs in a browser. */
export const useIsInBrowser = () => useBrowserValue(isInBrowser, false);
