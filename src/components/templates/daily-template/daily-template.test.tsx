// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { DailyKind } from '@/libraries/utilities/progress/daily-challenge';

import words from '@/libraries/constants/game-data/five-letter-words.json';
import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { challengeFor } from '@/libraries/utilities/progress/daily-challenge';

import DailyTemplate from './daily-template';

const TODAY = '2026-12-24';
const answer = words.answers[challengeFor(TODAY, 'word').seed % words.answers.length] as string;

/** The end of a game is held back a moment, so that the last guess can be seen. */
const PATIENCE = { timeout: 4000 };

const renderDaily = (kind: DailyKind) =>
  render(
    <I18nProvider>
      <DailyTemplate kind={kind} />
    </I18nProvider>
  );

const typeGuess = (guess: string) => {
  for (const letter of guess) fireEvent.keyDown(window, { key: letter });
  fireEvent.keyDown(window, { key: 'Enter' });
};

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date(2026, 11, 24, 12), toFake: ['Date'] });
});

afterEach(() => vi.useRealTimers());

describe('DailyTemplate', () => {
  it('shows the game of the day with nothing to choose, without accessibility violations', async () => {
    const { container } = renderDaily('score');

    expect(await screen.findByRole('heading', { level: 1, name: 'Falling Colors' })).toBeVisible();
    expect(screen.queryByRole('radiogroup', { name: 'Difficulty' })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('keeps the word of the day once it is solved, and leads on to the next game', async () => {
    renderDaily('word');
    await screen.findByRole('button', { name: /enter/i });
    typeGuess(answer);

    expect(await screen.findByRole('link', { name: 'Next: Puzzle' }, PATIENCE)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Play again' })).not.toBeInTheDocument();
    expect(localStorage.getItem('bentolino:daily-done')).toContain('"label":"1/7"');
    expect(localStorage.getItem('bentolino:record:five-letters')).toContain('"win":1');
  });

  it('goes on with the guesses of an earlier visit, and does not count the word twice', async () => {
    const firstVisit = renderDaily('word');
    await screen.findByRole('button', { name: /enter/i });
    typeGuess(answer);
    await screen.findByRole('link', { name: 'Next: Puzzle' }, PATIENCE);
    firstVisit.unmount();

    renderDaily('word');

    expect(await screen.findByRole('link', { name: 'Next: Puzzle' }, PATIENCE)).toBeVisible();
    expect(localStorage.getItem('bentolino:record:five-letters')).toContain('"win":1');
  });

  it('plays the word of an earlier day, without counting it for the days in a row', async () => {
    const DAY = '2026-12-20';
    const word = words.answers[challengeFor(DAY, 'word').seed % words.answers.length] as string;
    window.history.replaceState(null, '', `/daily/word/?day=${DAY}`);
    renderDaily('word');
    await screen.findByRole('button', { name: /enter/i });
    typeGuess(word);

    expect(await screen.findByRole('link', { name: 'Another day' }, PATIENCE)).toBeInTheDocument();
    expect(localStorage.getItem('bentolino:daily-done') ?? '').not.toContain(DAY);
    window.history.replaceState(null, '', '/');
  });
});
