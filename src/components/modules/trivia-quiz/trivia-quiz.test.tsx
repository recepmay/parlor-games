// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import triviaContent from '@/locales/en/content/trivia-quiz.json';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import TriviaQuiz from './trivia-quiz';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (mode: 'local' | 'solo', onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <TriviaQuiz {...GAME_PROPS_STUB} difficulty="medium" mode={mode} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

/** The stored entry for the question on screen, found by its text. */
function currentEntry() {
  const prompt = screen.getByRole('heading', { level: 3 }).textContent;
  const entry = triviaContent.questions.find((question) => question.question === prompt);
  if (!entry) throw new Error(`Unknown question "${prompt}"`);

  return entry;
}

const answerRight = () => press(new RegExp(`^${escapePattern(currentEntry().answer)}$`));
const answerWrong = () => press(new RegExp(`^${escapePattern(currentEntry().wrong[0] ?? '')}$`));
const next = () => press(/Next question|See the result/);
const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

describe('TriviaQuiz', () => {
  it('has no accessibility violations on the setup or on a question', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <TriviaQuiz {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();

    press('Start quiz');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('only asks questions from the chosen category', () => {
    renderGame('solo');
    fireEvent.change(screen.getByRole('combobox', { name: 'Topic' }), {
      target: { value: 'sport' },
    });
    press('Start quiz');

    for (let index = 0; index < 10; index++) {
      expect(currentEntry().category).toBe('sport');
      answerRight();
      next();
    }
  });

  it('scores a right answer with a time bonus and explains it', () => {
    renderGame('solo');
    press('Start quiz');
    advanceSeconds(5);

    answerRight();

    expect(screen.getByText('Correct! +20 points.')).toBeInTheDocument();
    expect(screen.getByText(currentEntry().explanation)).toBeInTheDocument();
    expect(screen.getByText('Score').nextElementSibling).toHaveTextContent('20');
  });

  it('shows the right answer after a wrong one and gives no points', () => {
    renderGame('solo');
    press('Start quiz');

    answerWrong();

    expect(screen.getByText('Not quite.')).toBeInTheDocument();
    expect(screen.getByText('Score').nextElementSibling).toHaveTextContent('0');
    expect(screen.getByRole('button', { name: currentEntry().answer })).toBeDisabled();
  });

  it('counts a question as missed when the timer runs out', () => {
    renderGame('solo');
    press('Start quiz');

    advanceSeconds(15);

    expect(screen.getByText('Time is up.')).toBeInTheDocument();
    expect(screen.getByText('Correct').nextElementSibling).toHaveTextContent('0/1');
  });

  it('reports a solo win from six right answers', () => {
    const onFinish = renderGame('solo');
    press('Start quiz');

    for (let index = 0; index < 10; index++) {
      if (index < 6) answerRight();
      else answerWrong();
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ headline: '6 of 10 correct', outcome: 'win' })
    );
  });

  it('reports a solo loss below six right answers', () => {
    const onFinish = renderGame('solo');
    press('Start quiz');

    for (let index = 0; index < 10; index++) {
      answerWrong();
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  it('alternates the players and reports the winner of a two-player quiz', () => {
    const onFinish = renderGame('local');
    press('Start quiz');
    expect(screen.getByText('Player 1, it is your question.')).toBeInTheDocument();

    for (let index = 0; index < 10; index++) {
      if (index % 2 === 0) answerRight();
      else answerWrong();
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });

  it('starts a new quiz with a fresh question order when it is mounted again', () => {
    const firstPrompts: string[] = [];

    for (let attempt = 0; attempt < 5; attempt++) {
      const { unmount } = render(
        <I18nProvider>
          <TriviaQuiz {...GAME_PROPS_STUB} mode="solo" />
        </I18nProvider>
      );

      press('Start quiz');
      firstPrompts.push(currentEntry().question);
      unmount();
    }

    expect(new Set(firstPrompts).size).toBeGreaterThan(1);
  });
});
