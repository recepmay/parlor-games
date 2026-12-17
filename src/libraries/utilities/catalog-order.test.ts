import { describe, expect, it } from 'vitest';

import { fameTierOf } from '@/libraries/constants/game-fame';
import { GAMES } from '@/libraries/constants/games';
import { orderForCatalog } from '@/libraries/utilities/catalog-order';

describe('orderForCatalog', () => {
  const ordered = orderForCatalog(GAMES);

  it('shows every game exactly once', () => {
    expect(ordered).toHaveLength(GAMES.length);
    expect(new Set(ordered.map((game) => game.slug)).size).toBe(GAMES.length);
  });

  it('puts the best-known games first and the unusual ones last', () => {
    const tiers = ordered.map((game) => fameTierOf(game.slug));
    expect(tiers).toEqual([...tiers].sort());
    expect(ordered[0] && fameTierOf(ordered[0].slug)).toBe(0);
  });
});
