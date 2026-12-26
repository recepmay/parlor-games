// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import MapHunt from './map-hunt';
import * as geo from './map-hunt.geo';

describe('MapHunt', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <MapHunt {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts a match on the map of Turkey once it is loaded', async () => {
    render(
      <I18nProvider>
        <MapHunt {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Turk|Türk/ }));

    expect(await screen.findByRole('heading', { name: /^Find / })).toBeInTheDocument();
  });

  it('lets the player choose again when a map cannot be loaded', async () => {
    vi.spyOn(geo, 'loadMapData').mockRejectedValueOnce(new Error('offline'));
    render(
      <I18nProvider>
        <MapHunt {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Europe' }));

    expect(await screen.findByText(/map could not be loaded/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Europe' }));
    expect(await screen.findByRole('heading', { name: /^Find / })).toBeInTheDocument();
  });
});
