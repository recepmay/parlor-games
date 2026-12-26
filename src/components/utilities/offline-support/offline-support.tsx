'use client';

import { useEffect } from 'react';

import { startOfflineSupport } from '@/libraries/utilities/browser/offline';

/** Draws nothing. It starts the offline worker once the page has settled, so it never slows it down. */
function OfflineSupport() {
  useEffect(() => {
    // While developing, saved files would hide every change.
    if (process.env.NODE_ENV !== 'production') return;

    if (document.readyState === 'complete') {
      void startOfflineSupport();

      return;
    }

    const start = () => void startOfflineSupport();
    window.addEventListener('load', start, { once: true });

    return () => window.removeEventListener('load', start);
  }, []);

  return null;
}

OfflineSupport.displayName = 'OfflineSupport';

export default OfflineSupport;
