// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import SecretSketch from './secret-sketch';
import { stubCanvas } from './secret-sketch.stubs';

beforeEach(() => {
  vi.useFakeTimers();
  stubCanvas();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <SecretSketch {...LOCAL_GAME_PROPS_STUB} difficulty="medium" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

/** Hands over, reads the secret word from the private screen and starts the round. */
function startRound(): string {
  press(/I am the drawer/);
  const heading = screen.getByRole('heading', { name: /^Your word: / });
  const word = heading.textContent?.replace('Your word: ', '') ?? '';
  press('Start drawing');

  return word;
}

const guess = (text: string) => {
  fireEvent.change(screen.getByLabelText(/your guess/), { target: { value: text } });
  press('Guess');
};

const playRoundUnguessed = () => {
  startRound();
  advanceSeconds(60);
  press(/Next round|See the result/);
};

describe('SecretSketch', () => {
  it('has no accessibility violations on the hand-over or while drawing', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <SecretSketch {...LOCAL_GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();

    startRound();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('keeps the word away from the guesser until the drawer asks to see it', () => {
    renderGame();
    expect(screen.getByRole('heading', { name: 'Player 1 draws' })).toBeInTheDocument();
    const word = startRound();

    expect(screen.queryByText(new RegExp(word))).not.toBeInTheDocument();

    press('Show me the word');
    expect(screen.getByText(`Your word: ${word}`)).toBeInTheDocument();
  });

  it('scores a right guess for both players and offers the next round', () => {
    renderGame();
    const word = startRound();
    advanceSeconds(10);

    guess(word);

    expect(screen.getByText(/Player 2 guessed it/)).toBeInTheDocument();
    expect(screen.getByText('Player 1').nextElementSibling).toHaveTextContent('1');
    expect(screen.getByText('Player 2').nextElementSibling).toHaveTextContent('4');
    expect(screen.getByRole('button', { name: 'Next round' })).toBeInTheDocument();
  });

  it('lists wrong guesses and lets the guesser carry on', () => {
    renderGame();
    const word = startRound();

    guess('zzzz');

    expect(screen.getByText('Not it: zzzz')).toBeInTheDocument();
    guess(word);
    expect(screen.getByText(/guessed it/)).toBeInTheDocument();
  });

  it('ends the round with no points when the timer runs out', () => {
    renderGame();
    const word = startRound();

    advanceSeconds(60);

    expect(screen.getByText(`Time is up. The word was ${word}.`)).toBeInTheDocument();
    expect(screen.getByLabelText(/your guess/)).toBeDisabled();
  });

  it('swaps roles in the next round', () => {
    renderGame();
    playRoundUnguessed();

    expect(screen.getByRole('heading', { name: 'Player 2 draws' })).toBeInTheDocument();
    expect(screen.getByText('Round 2 of 4')).toBeInTheDocument();
  });

  it('finishes after four rounds and reports the winner', () => {
    const onFinish = renderGame();
    press(/I am the drawer/);

    const word =
      screen
        .getByRole('heading', { name: /^Your word: / })
        .textContent?.replace('Your word: ', '') ?? '';

    press('Start drawing');
    guess(word);
    press('Next round');
    playRoundUnguessed();
    playRoundUnguessed();
    playRoundUnguessed();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(word).not.toBe('');
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });
});
