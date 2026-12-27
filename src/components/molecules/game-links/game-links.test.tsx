// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GameLinks from './game-links';
import { GAME_LINKS_STUB } from './game-links.stubs';

describe('GameLinks', () => {
  it('leads to each game, without accessibility violations', async () => {
    const onLeave = vi.fn();

    const { container } = render(<GameLinks games={GAME_LINKS_STUB} onLeave={onLeave} />, {
      wrapper: I18nProvider,
    });

    const [first] = screen.getAllByRole('link');
    expect(first).toHaveAttribute('href', '/games/sudoku');
    expect(first).toHaveTextContent('SudokuBrain');
    fireEvent.click(first as HTMLElement);
    expect(onLeave).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });
});
