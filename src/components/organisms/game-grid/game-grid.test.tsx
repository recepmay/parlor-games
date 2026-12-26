// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { gamesOfCollection } from '@/libraries/constants/collections';
import { I18nProvider } from '@/libraries/contexts/i18n-context';

import GameGrid from './game-grid';

describe('GameGrid', () => {
  it('links to every game, without accessibility violations', async () => {
    const games = gamesOfCollection('word-games');

    const { container } = render(
      <I18nProvider>
        <GameGrid games={games} />
      </I18nProvider>
    );

    expect(screen.getAllByRole('link')).toHaveLength(games.length);
    expect(await axe(container)).toHaveNoViolations();
  });
});
