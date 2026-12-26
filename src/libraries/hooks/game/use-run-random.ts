'use client';

import { useState } from 'react';

import { randomFromSeed } from '@/libraries/utilities/game/seeded-random';

/**
 * The random numbers of one run. With a seed they come in the same order every time, which is how
 * everybody in an online match gets the same obstacles. Without one, every run is different.
 */
export function useRunRandom(seed: number | undefined): () => number {
  const [random] = useState(() => (seed === undefined ? Math.random : randomFromSeed(seed)));

  return random;
}
