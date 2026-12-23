// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { GAME_SLUGS } from '@/libraries/constants/games';
import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GameCatalog from './game-catalog';

describe('GameCatalog', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <GameCatalog slugs={GAME_SLUGS} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('lists the games', () => {
    render(
      <I18nProvider>
        <GameCatalog slugs={GAME_SLUGS} />
      </I18nProvider>
    );

    expect(screen.getAllByRole('link').length).toBeGreaterThan(0);
  });

  it('narrows the games by what is typed', () => {
    render(
      <I18nProvider>
        <GameCatalog slugs={GAME_SLUGS} />
      </I18nProvider>
    );
    const before = screen.getAllByRole('listitem').length;

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search games' }), {
      target: { value: 'tic-tac' },
    });

    const after = screen.getAllByRole('listitem').length;
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(before);
  });

  it('finds multiplayer games by the word multiplayer', () => {
    render(
      <I18nProvider>
        <GameCatalog slugs={GAME_SLUGS} />
      </I18nProvider>
    );

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search games' }), {
      target: { value: 'multiplayer' },
    });

    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('filters by how you play', () => {
    render(
      <I18nProvider>
        <GameCatalog slugs={GAME_SLUGS} />
      </I18nProvider>
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'How you play' }), {
      target: { value: 'online' },
    });

    expect(screen.getByRole('status')).toHaveTextContent(/^\d+ games$/);
    expect(screen.queryByText('Sudoku')).toBeNull();
  });

  it('says so, and offers to clear, when nothing matches', () => {
    render(
      <I18nProvider>
        <GameCatalog slugs={GAME_SLUGS} />
      </I18nProvider>
    );

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search games' }), {
      target: { value: 'zzzzqqq' },
    });

    expect(screen.getByText(/No games match/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(1);
  });
});
