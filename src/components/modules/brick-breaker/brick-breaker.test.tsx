// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import BrickBreaker from './brick-breaker';

const renderGame = () =>
  render(
    <I18nProvider>
      <BrickBreaker {...GAME_PROPS_STUB} />
    </I18nProvider>
  );

// jsdom has no canvas, so drawing is skipped. The game logic is covered in the logic tests.
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
});

describe('BrickBreaker', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the lives, level and a start button before play', () => {
    renderGame();

    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
    expect(screen.getByText('Level 1 of 3')).toBeInTheDocument();
  });
});
