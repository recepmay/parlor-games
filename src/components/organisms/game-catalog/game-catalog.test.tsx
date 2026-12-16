// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GameCatalog from './game-catalog';

describe('GameCatalog', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <GameCatalog />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('lists the games', () => {
    render(
      <I18nProvider>
        <GameCatalog />
      </I18nProvider>
    );

    expect(screen.getAllByRole('link').length).toBeGreaterThan(0);
  });
});
