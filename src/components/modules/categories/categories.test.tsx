// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { COUNTRIES } from '@/libraries/constants/game-data/countries';
import { I18nProvider } from '@/libraries/contexts/i18n-context';
import categoryContent from '@/locales/en/content/categories.json';
import { GAME_PROPS_STUB } from '@/types/game.stubs';

import Categories from './categories';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const renderGame = (mode: 'local' | 'solo', onFinish = vi.fn()) => {
  render(
    <I18nProvider>
      <Categories {...GAME_PROPS_STUB} difficulty="medium" mode={mode} onFinish={onFinish} />
    </I18nProvider>
  );

  return onFinish;
};

const press = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }));

const advanceSeconds = (seconds: number) =>
  act(() => {
    vi.advanceTimersByTime(seconds * 1000);
  });

const ANSWERS_BY_CATEGORY: Record<string, readonly string[]> = {
  Animals: categoryContent.animals,
  Countries: COUNTRIES.map((country) => country.name),
  Food: categoryContent.food,
  Professions: categoryContent.professions,
  Sports: categoryContent.sports,
};

/** The category and letter of the round on screen. */
function currentRound() {
  const category = screen.getByRole('heading', { level: 3 }).textContent ?? '';

  const letter =
    /Starts with (\w)/.exec(screen.getByText(/^Starts with /).textContent ?? '')?.[1] ?? '';

  return { category, letter };
}

const validAnswer = () => {
  const { category, letter } = currentRound();

  const answer = (ANSWERS_BY_CATEGORY[category] ?? []).find((item) =>
    item.toLowerCase().startsWith(letter.toLowerCase())
  );

  if (!answer) throw new Error(`No ${category} answer for ${letter}`);

  return answer;
};

const answer = (text: string) => {
  fireEvent.change(screen.getByLabelText(/your answer/), { target: { value: text } });
  press('Answer');
};

const next = () => press(/Next round|See the result/);

describe('Categories', () => {
  it('has no accessibility violations', async () => {
    vi.useRealTimers();

    const { container } = render(
      <I18nProvider>
        <Categories {...GAME_PROPS_STUB} mode="solo" />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows a category and a letter for each round', () => {
    renderGame('solo');

    const { category, letter } = currentRound();

    expect(Object.keys(ANSWERS_BY_CATEGORY)).toContain(category);
    expect(letter).toMatch(/^[A-Z]$/);
    expect(screen.getByText('Round 1 of 8')).toBeInTheDocument();
  });

  it('scores a valid answer with a time bonus', () => {
    renderGame('solo');
    advanceSeconds(3);

    answer(validAnswer());

    expect(screen.getByText(/is right! \+25 points\./)).toBeInTheDocument();
    expect(screen.getByText('Score').nextElementSibling).toHaveTextContent('25');
  });

  it('refuses an answer that starts with another letter and one that is not in the lists', () => {
    renderGame('solo');
    const { letter } = currentRound();
    const otherLetter = letter === 'Z' ? 'Y' : 'Z';

    answer(`${otherLetter}ebra`);
    expect(screen.getByText(`The answer must start with ${letter}.`)).toBeInTheDocument();

    answer(`${letter}qzjxkv`);
    expect(screen.getByText('Not in the lists. Try another answer.')).toBeInTheDocument();
    expect(screen.getByLabelText(/your answer/)).toBeEnabled();
  });

  it('ends the round with examples when the timer runs out or the player passes', () => {
    renderGame('solo');

    advanceSeconds(18);
    expect(screen.getByText(/Time is up\. For example: /)).toBeInTheDocument();

    next();
    press('Pass this round');
    expect(screen.getByText(/Passed\. For example: /)).toBeInTheDocument();
  });

  it('reports a solo win from five answered rounds', () => {
    const onFinish = renderGame('solo');

    for (let round = 0; round < 8; round++) {
      if (round < 5) answer(validAnswer());
      else press('Pass this round');
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith(
      expect.objectContaining({ headline: '5 of 8 answered', outcome: 'win' })
    );
  });

  it('reports a solo loss with fewer answered rounds', () => {
    const onFinish = renderGame('solo');

    for (let round = 0; round < 8; round++) {
      press('Pass this round');
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'lose' }));
  });

  it('alternates the players and reports the winner of a two-player game', () => {
    const onFinish = renderGame('local');
    expect(screen.getByText('Player 1, it is your round.')).toBeInTheDocument();

    for (let round = 0; round < 8; round++) {
      if (round % 2 === 0) answer(validAnswer());
      else press('Pass this round');
      next();
    }

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ outcome: 'win' }));
  });
});
