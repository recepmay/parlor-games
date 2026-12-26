// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import NumberDetective from './number-detective';

vi.mock('./number-detective.logic', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./number-detective.logic')>()),
  createQuestion: () => ({
    answer: 8,
    hiddenIndex: 3,
    kind: 'add',
    terms: [2, 4, 6, 8, 10, 12],
  }),
}));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <NumberDetective {...GAME_PROPS_STUB} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const answer = (text: string) => {
  fireEvent.change(screen.getByLabelText('Missing number'), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Check answer' }));
};

const nextRound = () =>
  act(() => {
    vi.advanceTimersByTime(1600);
  });

describe('Number Detective', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <NumberDetective {...GAME_PROPS_STUB} />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('hides one number of the sequence', () => {
    renderGame();

    expect(screen.getByRole('listitem', { name: 'Hidden number' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
  });

  it('scores a right answer and moves on to the next question', () => {
    renderGame();

    answer('8');
    expect(screen.getByText('Right! +100 points.')).toBeInTheDocument();
    nextRound();

    expect(screen.getByText('Score').nextSibling?.textContent).toBe('100');
    expect(screen.getByText('Question 2 of 10')).toBeInTheDocument();
  });

  it('costs a life for a wrong answer and shows the real number', () => {
    renderGame();

    answer('9');

    expect(screen.getByText('Lives').nextSibling?.textContent).toBe('2');
    expect(screen.getByText('Not quite. The missing number was 8.')).toBeInTheDocument();
  });

  it('rejects text that is not a whole number without costing a life', () => {
    renderGame();

    answer('eight');

    expect(screen.getByText('Enter a whole number.')).toBeInTheDocument();
    expect(screen.getByText('Lives').nextSibling?.textContent).toBe('3');
  });

  it('gives a hint once, and a hinted answer earns half the points', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Hint' }));
    expect(screen.getByText(/the same number is added/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Hint' })).toBeDisabled();
    answer('8');

    expect(screen.getByText('Right! +50 points.')).toBeInTheDocument();
  });

  it('loses after three wrong answers', () => {
    const onFinish = renderGame();

    for (let attempt = 0; attempt < 3; attempt++) {
      answer('1');
      nextRound();
    }

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  it('wins after ten questions with a life to spare', () => {
    const onFinish = renderGame();

    for (let round = 0; round < 10; round++) {
      answer('8');
      nextRound();
    }

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
