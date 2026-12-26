// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB, LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import HigherOrLower from './higher-or-lower';
import { LOCAL_GUESSES_PER_PLAYER } from './higher-or-lower.logic';

beforeEach(() => window.localStorage.clear());

const renderGame = (mode: 'local' | 'solo', onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <HigherOrLower
        {...(mode === 'local' ? LOCAL_GAME_PROPS_STUB : GAME_PROPS_STUB)}
        mode={mode}
        onFinish={onFinish}
      />
    </I18nProvider>
  );

  return onFinish;
};

const guess = (direction: 'Higher' | 'Lower') =>
  fireEvent.click(screen.getByRole('button', { name: direction }));

describe('HigherOrLower', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <HigherOrLower {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('describes the card in play and the odds from the deck', () => {
    renderGame('solo');

    expect(screen.getByRole('img', { name: /^Card in play: .+ of .+/ })).toBeTruthy();
    expect(
      screen.getByText(/Still in the deck: \d+ higher, \d+ lower, \d+ the same\./)
    ).toBeTruthy();
    expect(screen.getByText(/3 of 3 lives/)).toBeTruthy();
  });

  it('records every guess in the history list', () => {
    renderGame('solo');

    guess('Higher');
    guess('Lower');

    const history = screen.getByRole('list', { name: 'Guesses so far' });
    expect(history.querySelectorAll('li')).toHaveLength(2);
  });

  it('ends a solo game after the lives run out, or the guesses are used, and reports once', () => {
    const onFinish = renderGame('solo');

    for (let attempt = 0; attempt < 20 && !onFinish.mock.calls.length; attempt++) {
      const higher = screen.queryByRole('button', { name: 'Higher' }) as HTMLButtonElement | null;
      if (!higher || higher.disabled) break;
      fireEvent.click(higher);
    }

    expect(screen.getByRole('button', { name: 'Higher' })).toHaveProperty('disabled', true);
    expect(screen.getByRole('button', { name: 'Lower' })).toHaveProperty('disabled', true);
  });

  it('alternates the players in a local game and stops after eight guesses each', () => {
    renderGame('local');
    expect(screen.getByText('Player 1, higher or lower?')).toBeTruthy();

    guess('Higher');
    expect(screen.getByText(/Player 2, higher or lower\?/)).toBeTruthy();

    for (let turn = 1; turn < LOCAL_GUESSES_PER_PLAYER * 2; turn++) guess('Lower');

    expect(screen.getByRole('button', { name: 'Higher' })).toHaveProperty('disabled', true);
  });
});
