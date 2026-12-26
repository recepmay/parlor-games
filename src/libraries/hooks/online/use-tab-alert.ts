'use client';

import { useEffect } from 'react';

import { showAlert } from '@/libraries/utilities/browser/alerts';

/** The title of the page itself, while an alert is in its place. Two alerts can follow each other. */
let pageTitle: null | string = null;

/**
 * Puts a message in the title of the browser tab when it changes while the tab is hidden, for
 * example when a friend joins while the link is being sent. The title returns with the person.
 * Whoever switched alerts on in the settings gets a notification as well.
 */
export function useTabAlert(message: null | string) {
  useEffect(() => {
    if (message === null || !document.hidden) return;

    const restore = () => {
      if (!document.hidden) restoreTitle();
    };

    pageTitle ??= document.title;
    document.title = message;
    void showAlert(message);
    document.addEventListener('visibilitychange', restore);

    return () => {
      document.removeEventListener('visibilitychange', restore);
      restoreTitle();
    };
  }, [message]);
}

function restoreTitle() {
  if (pageTitle === null) return;
  document.title = pageTitle;
  pageTitle = null;
}
