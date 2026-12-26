// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import GuessTheNumber from './guess-the-number';

const SECRET = 63;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue((SECRET - 1) / 100);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <GuessTheNumber {...GAME_PROPS_STUB} difficulty="medium" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const guess = (value: string) => {
  fireEvent.change(screen.getByLabelText(/^Your guess, from/), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Guess' }));
};

describe('GuessTheNumber', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <GuessTheNumber {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    guess('50');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('gives a higher or lower hint and narrows the range', () => {
    renderGame();

    guess('30');
    expect(screen.getByText('30 is too low. Go higher.')).toBeInTheDocument();
    expect(screen.getByText('The number is between 31 and 100.')).toBeInTheDocument();

    guess('80');
    expect(screen.getByText('80 is too high. Go lower.')).toBeInTheDocument();
    expect(screen.getByText('The number is between 31 and 79.')).toBeInTheDocument();
  });

  it('counts only guesses that were accepted', () => {
    renderGame();

    guess('abc');
    expect(screen.getByText('Enter a whole number from 1 to 100.')).toBeInTheDocument();
    guess('500');
    expect(screen.getByText('Pick a number from 1 to 100.')).toBeInTheDocument();
    guess('20');
    guess('20');
    expect(screen.getByText('You already tried that number.')).toBeInTheDocument();

    expect(screen.getByText('Attempts').nextElementSibling).toHaveTextContent('1');
  });

  it('reports a win with the number of attempts', () => {
    const onFinish = renderGame();
    guess('10');

    guess(String(SECRET));

    expect(screen.getByText(`${SECRET} is right! You found it in 2 attempts.`)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Your guess, from/)).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ headline: 'Found in 2 attempts', outcome: 'win' })
    );
  });
});
