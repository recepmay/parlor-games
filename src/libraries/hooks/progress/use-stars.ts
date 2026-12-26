'use client';

import { useMemo } from 'react';

import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import { countStars, parseStars, STARS_KEY } from '@/libraries/utilities/progress/stars';

import { useRecord } from './use-record';

/** The stars of a game on this device. */
export function useStars(slug: string): number {
  const text = useStoredText(STARS_KEY);
  const { record } = useRecord(slug);
  const kept = useMemo(() => parseStars(text)[slug], [slug, text]);

  return countStars(kept, record.win);
}
