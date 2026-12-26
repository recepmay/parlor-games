// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import statementContent from '@/locales/en/content/true-or-false.json';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import TrueOrFalse from './true-or-false';

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
});

afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <TrueOrFalse {...GAME_PROPS_STUB} difficulty="medium" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

function currentEntry() {
  const text = screen.getByRole('heading', { level: 3 }).textContent;
  const entry = statementContent.statements.find((candidate) => candidate.statement === text);
  if (!entry) throw new Error(`Unknown statement "${text}"`);

  return entry;
}

const answerRight = () => press(currentEntry().isTrue ? 'True' : 'False');
const answerWrong = () => press(currentEntry().isTrue ? 'False' : 'True');
const next = () => press(/Next statement|See the result/);

describe('TrueOrFalse', () => {
  it('has no accessibility violations before and during a round', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <TrueOrFalse {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();

    press('Start round');

    expect(await axe(container)).toHaveNoViolations();
  });

  it('gives immediate feedback with points and an explanation', () => {
    renderGame();
    press('Start round');
    advanceSeconds(2);

    answerRight();

    expect(screen.getByText('Correct! +16 points.')).toBeInTheDocument();
    expect(screen.getByText(currentEntry().explanation)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'True' })).toBeDisabled();
  });

  it('counts consecutive correct answers and resets the streak on a mistake', () => {
    renderGame();
    press('Start round');

    answerRight();
    next();
    answerRight();
    expect(screen.getByText(/2 in a row/)).toBeInTheDocument();
    expect(screen.getByText('Streak').nextElementSibling).toHaveTextContent('2');

    next();
    answerWrong();
    expect(screen.getByText('Streak').nextElementSibling).toHaveTextContent('0');
  });

  it('remembers the best streak between rounds', () => {
    renderGame();
    press('Start round');
    answerRight();
    next();
    answerRight();
    next();
    answerRight();

    expect(window.localStorage.getItem('bentolino:best:true-or-false-streak')).toBe('3');
  });

  it('counts a statement as missed when the timer runs out', () => {
    renderGame();
    press('Start round');

    advanceSeconds(8);

    expect(screen.getByText('Time is up.')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('0 s left');
  });

  it('reports a win from eight right answers, then a loss with fewer', () => {
    const onFinish = renderGame();
    press('Start round');

    for (let index = 0; index < 12; index++) {
      if (index < 8) answerRight();
      else answerWrong();
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ headline: '8 of 12 right', outcome: 'win' })
    );
  });

  it('reports a loss when too few answers were right', () => {
    const onFinish = renderGame();
    press('Start round');

    for (let index = 0; index < 12; index++) {
      answerWrong();
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });
});
