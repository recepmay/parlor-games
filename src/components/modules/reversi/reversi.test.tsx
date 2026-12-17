// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Reversi from './reversi';

const renderGame = () =>
  render(
    <I18nProvider>
      <Reversi {...GAME_PROPS_STUB} mode="local" />
    </I18nProvider>
  );

describe('Reversi', () => {
  it('has no accessibility violations', async () => {
    const { container } = renderGame();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('enables only the four legal opening squares and places a disc when one is pressed', () => {
    renderGame();

    const enabled = screen
      .getAllByRole('button')
      .filter((button) => !button.hasAttribute('disabled'));
    expect(enabled).toHaveLength(4);

    fireEvent.click(enabled[0] as HTMLElement);

    expect(
      screen.getAllByRole('button').filter((button) => !button.hasAttribute('disabled'))
    ).toHaveLength(3);
  });
});
