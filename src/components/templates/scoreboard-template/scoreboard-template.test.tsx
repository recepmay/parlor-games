// @vitest-environment jsdom

import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { earnPoints } from '@/libraries/utilities/progress/points';
import { scorecardHref } from '@/libraries/utilities/progress/scorecard';

import ScoreboardTemplate from './scoreboard-template';

const TODAY = '2026-12-24';

const ADA_LINK = scorecardHref({
  id: 'abcdefgh12345678',
  name: 'Ada',
  points: { bluff: 0, brain: 30, quick: 0, trivia: 0, word: 100, world: 0 },
});

const setup = () =>
  render(
    <I18nProvider>
      <ScoreboardTemplate />
    </I18nProvider>
  );

const readRanking = () =>
  within(screen.getByRole('list', { name: 'Ranking' }))
    .getAllByRole('listitem')
    .map((player) => player.textContent);

describe('ScoreboardTemplate', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/scoreboard/');
    earnPoints('win', { level: 'hard', slug: 'sudoku' }, TODAY);
    earnPoints('win', { level: 'medium', slug: 'hangman' }, TODAY);
  });

  it('has no accessibility violations, with and without a friend at the door', async () => {
    const { container, unmount } = setup();
    expect(await axe(container)).toHaveNoViolations();
    unmount();

    window.history.replaceState(null, '', ADA_LINK);
    expect(await axe(setup().container)).toHaveNoViolations();
  });

  it('shows the level and the points of every category', () => {
    setup();

    expect(screen.getByText('110 points')).toBeInTheDocument();
    expect(screen.getByText('Level 2. 140 points to level 3.')).toBeInTheDocument();
    expect(screen.getByText('Brain', { selector: 'li span' }).parentElement).toHaveTextContent(
      'Brain90'
    );
  });

  it('shows the games of a category', () => {
    setup();

    fireEvent.click(screen.getByRole('button', { name: 'Words' }));
    expect(readRanking()).toEqual(['1You20']);
    expect(screen.getByRole('link', { name: 'Hangman' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'World' }));
    expect(screen.getByText('No points here yet.')).toBeInTheDocument();
  });

  it('adds a friend only after a yes, and can remove them again', () => {
    window.history.replaceState(null, '', ADA_LINK);
    setup();
    expect(readRanking()).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Add to my scoreboard' }));

    expect(readRanking().map((text) => text?.slice(0, 4))).toEqual(['1Ada', '2You']);
    expect(window.location.search).toBe('');

    fireEvent.click(screen.getByRole('button', { name: 'Brain' }));
    expect(readRanking()[0]).toContain('You');

    fireEvent.click(screen.getByRole('button', { name: 'Remove Ada' }));
    expect(readRanking()).toHaveLength(1);
  });

  it('does not keep a card that was refused', () => {
    window.history.replaceState(null, '', ADA_LINK);
    setup();

    fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

    expect(readRanking()).toHaveLength(1);
    expect(window.localStorage.getItem('bentolino:friends')).toBeNull();
  });

  it('sends the own points as a link', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    setup();

    fireEvent.click(screen.getByRole('button', { name: 'Send my scorecard' }));

    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('points=20.90.0.0.0.0'));
    vi.unstubAllGlobals();
  });
});
