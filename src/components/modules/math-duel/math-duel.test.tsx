// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import MathDuel from './math-duel';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn(), difficulty: 'easy' | 'hard' = 'easy') => {
  render(
    <I18nProvider>
      <MathDuel {...GAME_PROPS_STUB} difficulty={difficulty} mode="local" onFinish={onFinish} />
    </I18nProvider>
  );
  return onFinish;
};

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

/** Reads the sum that is on screen and works out its answer. */
function currentAnswer(): number {
  const text = document.querySelector('[aria-hidden="true"]')?.textContent ?? '';
  const match = /(\d+) ([+−×÷]) (\d+)/.exec(text);
  if (!match) throw new Error(`No sum on screen: "${text}"`);
  const first = Number(match[1]);
  const second = Number(match[3]);
  return { '+': first + second, '÷': first / second, '×': first * second, '−': first - second }[
    match[2] as '+' | '÷' | '×' | '−'
  ];
}

const submit = (answer: number | string) => {
  fireEvent.change(screen.getByLabelText(/your answer/), { target: { value: String(answer) } });
  press('Answer');
};

describe('MathDuel', () => {
  it('has no accessibility violations on the hand-over or in play', async () => {
    vi.useRealTimers();
    const { container } = render(
      <I18nProvider>
        <MathDuel {...GAME_PROPS_STUB} mode="local" />
      </I18nProvider>
    );
    expect(await axe(container)).toHaveNoViolations();

    press('Start');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('asks player 1 to get ready before any sum is shown', () => {
    renderGame();

    expect(screen.getByRole('heading', { name: 'Player 1, get ready' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Answer' })).not.toBeInTheDocument();
  });

  it('scores a correct answer and shows a new sum', () => {
    renderGame();
    press('Start');

    submit(currentAnswer());

    expect(screen.getByText(/Correct! \+1/)).toBeInTheDocument();
    expect(screen.getByText('Player 1').nextElementSibling).toHaveTextContent('1');
  });

  it('gives no points for a wrong answer and reveals the right one', () => {
    renderGame();
    press('Start');

    submit(currentAnswer() + 1);

    expect(screen.getByText(/Not quite/)).toBeInTheDocument();
    expect(screen.getByText('Player 1').nextElementSibling).toHaveTextContent('0');
  });

  it('counts the time down and hands over when it runs out', () => {
    renderGame();
    press('Start');

    advanceSeconds(10);
    expect(screen.getByRole('timer')).toHaveTextContent('20 s left');

    advanceSeconds(20);
    expect(screen.getByRole('heading', { name: 'Player 2, get ready' })).toBeInTheDocument();
  });

  it('plays both turns and reports the winner', () => {
    const onFinish = renderGame();
    press('Start');
    submit(currentAnswer());
    advanceSeconds(30);

    press('Start');
    advanceSeconds(30);

    expect(screen.getByText('Player 1 wins.')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('reports a draw when both players score the same', () => {
    const onFinish = renderGame();
    press('Start');
    advanceSeconds(30);
    press('Start');
    advanceSeconds(30);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'draw' }));
  });
});
