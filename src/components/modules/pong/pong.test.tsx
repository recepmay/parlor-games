// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Pong from './pong';

const renderGame = (mode: 'cpu' | 'local') =>
  render(
    <I18nProvider>
      <Pong {...GAME_PROPS_STUB} mode={mode} />
    </I18nProvider>
  );

// jsdom has no canvas, so drawing is skipped. The game logic is covered in the logic tests.
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
});

describe('Pong', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame('cpu');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('waits for the player to press start', () => {
    renderGame('local');

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText('Player 1')).toBeInTheDocument();
  });
});
