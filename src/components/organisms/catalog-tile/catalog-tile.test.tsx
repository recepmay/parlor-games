// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { awardStars } from '@/libraries/utilities/progress/stars';

import CatalogTile, { type CatalogTileProps } from './catalog-tile';
import { CATALOG_TILE_STUB } from './catalog-tile.stubs';

const setup = (props: Partial<CatalogTileProps> = {}) =>
  render(
    <I18nProvider>
      <CatalogTile {...CATALOG_TILE_STUB} {...props} />
    </I18nProvider>
  );

describe('CatalogTile', () => {
  beforeEach(() => window.localStorage.clear());

  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('leads to the game', () => {
    setup();

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      expect.stringContaining('/games/tic-tac-toe')
    );
  });

  it('shows stars only once there are some', () => {
    const { unmount } = setup();
    expect(screen.queryByRole('img', { name: /stars/i })).not.toBeInTheDocument();
    unmount();

    awardStars('tic-tac-toe', 2);
    setup();

    expect(screen.getByRole('img', { name: '2 of 3 stars' })).toBeInTheDocument();
  });
});
