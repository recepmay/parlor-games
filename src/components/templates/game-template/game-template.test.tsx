// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GameTemplate from './game-template';
import { GAME_TEMPLATE_STUB } from './game-template.stubs';

describe('GameTemplate', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <GameTemplate {...GAME_TEMPLATE_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violations in the two-column layout', async () => {
    const { container } = render(
      <I18nProvider>
        <GameTemplate slug="rock-paper-scissors" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('keeps the title, settings and round info together with the game beside them', () => {
    const { getByLabelText, getByRole } = render(
      <I18nProvider>
        <GameTemplate slug="rock-paper-scissors" />
      </I18nProvider>
    );

    expect(getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(getByRole('radiogroup', { name: 'Difficulty' })).toBeInTheDocument();
    expect(getByLabelText('Round info')).toBeInTheDocument();
    expect(getByRole('region', { name: 'Game board' })).toBeInTheDocument();
  });
});
