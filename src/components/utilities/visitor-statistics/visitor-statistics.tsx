'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { countPage } from '@/libraries/utilities/browser/statistics';

/** Draws nothing. It counts every page that is opened, if the site has visitor statistics. */
function VisitorStatistics() {
  const path = usePathname();
  const countedPath = useRef<null | string>(null);

  useEffect(() => {
    if (countedPath.current === path) return;
    // Only the first page was reached from somewhere else.
    countPage(path, countedPath.current === null ? document.referrer : '');
    countedPath.current = path;
  }, [path]);

  return null;
}

VisitorStatistics.displayName = 'VisitorStatistics';

export default VisitorStatistics;
