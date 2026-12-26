import { describe, expect, it } from 'vitest';

import { catalogQueryFor, NO_FILTERS, readCatalogFilters } from './catalog-filters';

describe('catalog filters in the address', () => {
  it('come back as they were', () => {
    const filters = { category: 'brain', mode: 'solo', text: 'tic & tac' } as const;

    expect(readCatalogFilters(catalogQueryFor(filters))).toEqual(filters);
  });

  it('leave a clean address when nothing is filtered', () => {
    expect(catalogQueryFor(NO_FILTERS)).toBe('');
    expect(readCatalogFilters('')).toEqual(NO_FILTERS);
  });

  it('ignore what does not exist', () => {
    expect(readCatalogFilters('?category=sports&mode=alone')).toEqual(NO_FILTERS);
  });
});
