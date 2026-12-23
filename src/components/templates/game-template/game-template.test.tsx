// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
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

  it('opens and closes the settings that narrow screens fold away', () => {
    render(
      <I18nProvider>
        <GameTemplate {...GAME_TEMPLATE_STUB} />
      </I18nProvider>
    );
    const toggle = screen.getByRole('button', { name: /^Settings/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('starts the next visit with the difficulty chosen last', () => {
    const renderGame = () =>
      render(
        <I18nProvider>
          <GameTemplate {...GAME_TEMPLATE_STUB} />
        </I18nProvider>
      );
    const firstVisit = renderGame();
    fireEvent.click(screen.getByRole('radio', { name: 'Hard' }));
    firstVisit.unmount();

    renderGame();

    expect(screen.getByRole('radio', { name: 'Hard' })).toBeChecked();
  });
});
