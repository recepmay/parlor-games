// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import DotsAndBoxes from './dots-and-boxes';

const renderGame = () =>
  render(
    <I18nProvider>
      <DotsAndBoxes {...GAME_PROPS_STUB} mode="local" />
    </I18nProvider>
  );

describe('DotsAndBoxes', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('draws an edge, locks it, and passes the turn when no box is completed', () => {
    renderGame();
    expect(screen.getByText('Player 1 to draw a line.')).toBeInTheDocument();

    const first = screen.getAllByRole('button')[0] as HTMLElement;
    fireEvent.click(first);

    expect(screen.getByText('Player 2 to draw a line.')).toBeInTheDocument();
    expect(
      screen.getAllByRole('button').filter((button) => button.hasAttribute('disabled'))
    ).toHaveLength(1);
  });
});
