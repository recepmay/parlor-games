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

  it('shows the result in the place of the round info, so that nothing on the page moves', async () => {
    render(
      <I18nProvider>
        <GameTemplate slug="guess-the-number" />
      </I18nProvider>
    );
    const info = screen.getByLabelText('Round info');
    await screen.findByText(/^The number is between/);

    // Halving the range finds any number from 1 to 100 in seven guesses.
    for (let guess = 0; guess < 7 && !screen.queryByText(/^Found in/); guess++) {
      const [lowest = 0, highest = 0] = (
        screen.getByText(/^The number is between/).textContent.match(/\d+/g) ?? []
      ).map(Number);

      const field = screen.getByRole('textbox');
      fireEvent.change(field, { target: { value: String(Math.floor((lowest + highest) / 2)) } });
      fireEvent.submit(field);
    }

    const playAgain = await screen.findByRole('button', { name: 'Play again' });
    expect(info.parentElement).toContainElement(playAgain);
    expect(info).toBeInTheDocument();
  });
});
