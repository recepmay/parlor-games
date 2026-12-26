// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { toggleFavourite } from '@/libraries/utilities/progress/favourite-games';
import { rememberRecentGame } from '@/libraries/utilities/progress/recent-games';

import RecentGames from './recent-games';

beforeEach(() => window.localStorage.clear());

const renderRecentGames = () =>
  render(
    <I18nProvider>
      <RecentGames />
    </I18nProvider>
  );

describe('RecentGames', () => {
  it('shows nothing before any game was opened', () => {
    renderRecentGames();

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('links to the games opened last, newest first, without accessibility violations', async () => {
    rememberRecentGame('sudoku');
    rememberRecentGame('reversi');

    const { container } = renderRecentGames();

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Reversi',
      'Sudoku',
    ]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('puts the favourite games first, and lists each game once', () => {
    rememberRecentGame('sudoku');
    rememberRecentGame('nim');
    toggleFavourite('sudoku');

    renderRecentGames();

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'SudokuFavourite',
      'Nim',
    ]);
  });
});
