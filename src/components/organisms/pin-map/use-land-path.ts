'use client';

import { useEffect, useState } from 'react';

/** The outlines of the land, or an empty text until they are loaded. */
export function useLandPath(): string {
  const [land, setLand] = useState('');

  useEffect(() => {
    let isShown = true;
    import('./pin-map.land').then(
      ({ landPath }) => {
        if (isShown) setLand(landPath());
      },
      (error: unknown) => {
        // Without the land nobody can play. Thrown while rendering, it reaches the error page, which
        // offers to load everything again.
        if (isShown)
          setLand(() => {
            throw error;
          });
      }
    );

    return () => {
      isShown = false;
    };
  }, []);

  return land;
}
