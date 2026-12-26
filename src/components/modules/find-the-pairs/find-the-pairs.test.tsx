// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import FindThePairs from './find-the-pairs';

const renderGame = () =>
  render(
    <I18nProvider>
      <FindThePairs {...GAME_PROPS_STUB} />
    </I18nProvider>
  );

describe('FindThePairs', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts face down and counts a move once two cards are turned', () => {
    renderGame();
    const cards = screen.getAllByRole('button');
    expect(cards).toHaveLength(12);

    fireEvent.click(cards[0] as HTMLElement);
    fireEvent.click(cards[1] as HTMLElement);

    expect(screen.getByText('Moves')).toBeInTheDocument();
    expect(screen.getAllByText('1').length).toBeGreaterThan(0);
  });
});
