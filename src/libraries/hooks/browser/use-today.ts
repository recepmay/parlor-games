'use client';

import { useState, useSyncExternalStore } from 'react';

import { startVisibleInterval } from '@/libraries/utilities/browser/visible-interval';
import { dayKeyOf } from '@/libraries/utilities/progress/daily-challenge';

const DAY_CHECK_MILLISECONDS = 15_000;

/** No page is shown with a day before it runs in a browser, so any will do. */
const DAY_WHILE_BUILDING = '2026-12-23';

const readDay = () => dayKeyOf(new Date());

function subscribeToDay(onChange: () => void) {
  const stopInterval = startVisibleInterval(onChange, DAY_CHECK_MILLISECONDS);
  // Phones keep a page for days and only bring it back into view.
  document.addEventListener('visibilitychange', onChange);

  return () => {
    stopInterval();
    document.removeEventListener('visibilitychange', onChange);
  };
}

/** The day it is right now, also when the page stays open past midnight. */
export const useCurrentDay = (): string =>
  useSyncExternalStore(subscribeToDay, readDay, () => DAY_WHILE_BUILDING);

/** The day, kept from when the page was opened: midnight must not swap a game somebody is playing. */
export function useToday(): string {
  const [dayKey] = useState(readDay);

  return dayKey;
}
