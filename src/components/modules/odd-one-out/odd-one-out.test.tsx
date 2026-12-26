// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import OddOneOut from './odd-one-out';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <OddOneOut {...GAME_PROPS_STUB} difficulty="easy" mode="solo" onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

const optionButtons = () =>
  within(screen.getByRole('group', { name: 'Items to choose from' })).getAllByRole('button');

const next = () =>
  fireEvent.click(screen.getByRole('button', { name: /Next question|See the result/ }));

describe('OddOneOut', () => {
  it('has no accessibility violations while asking', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <OddOneOut {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows four items on easy, with a timer and a question counter', () => {
    renderGame();

    expect(optionButtons()).toHaveLength(4);
    expect(screen.getByText(/Question 1 of 10/)).toBeTruthy();
    expect(screen.getByText('12 s left')).toBeTruthy();
  });

  it('counts the time down and treats a timeout as a wrong answer with an explanation', () => {
    renderGame();

    advanceSeconds(12);

    expect(screen.getByText('Time is up.')).toBeTruthy();
    expect(optionButtons().every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.getByText('0/1')).toBeTruthy();
  });

  it('locks the question after an answer and moves on with the next button', () => {
    renderGame();

    fireEvent.click(optionButtons()[0] as HTMLElement);

    expect(optionButtons().every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
    next();
    expect(screen.getByText(/Question 2 of 10/)).toBeTruthy();
    expect(screen.getByText('12 s left')).toBeTruthy();
  });

  it('finishes after ten questions and reports the result once', () => {
    const onFinish = renderGame();

    for (let question = 0; question < 10; question++) {
      advanceSeconds(12);
      next();
    }

    advanceSeconds(1);

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]?.[0]).toMatchObject({
      headline: '0 of 10 right',
      outcome: 'lose',
    });
  });
});
