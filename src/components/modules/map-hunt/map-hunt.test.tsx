// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import MapHunt from './map-hunt';

describe('MapHunt', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <MapHunt {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts a match on the map of Turkey', () => {
    render(
      <I18nProvider>
        <MapHunt {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Turk|Türk/ }));

    expect(screen.getByRole('heading', { name: /^Find / })).toBeInTheDocument();
  });
});
