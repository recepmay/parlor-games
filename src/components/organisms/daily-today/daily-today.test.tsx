// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import DailyToday from './daily-today';

const renderToday = () =>
  render(
    <I18nProvider>
      <DailyToday />
    </I18nProvider>
  );

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date(2026, 11, 24, 21, 30), toFake: ['Date'] });
});

afterEach(() => vi.useRealTimers());

describe('DailyToday', () => {
  it('links to the three games of the day, without accessibility violations', async () => {
    const { container } = renderToday();

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/daily/word',
      '/daily/puzzle',
      '/daily/score',
    ]);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('brings the games of the next day when the page stays open past midnight', () => {
    renderToday();
    const puzzle = screen.getByRole('link', { name: /Puzzle/ }).textContent;

    vi.setSystemTime(new Date(2026, 11, 25, 8));
    fireEvent(document, new Event('visibilitychange'));

    expect(screen.getByRole('link', { name: /Puzzle/ }).textContent).not.toBe(puzzle);
  });

  it('keeps the games of the day beside a game that is played past midnight, and points on', () => {
    render(
      <I18nProvider>
        <DailyToday current="word" />
      </I18nProvider>
    );
    const puzzle = screen.getByRole('link', { name: /Puzzle/ }).textContent;

    vi.setSystemTime(new Date(2026, 11, 25, 8));
    fireEvent(document, new Event('visibilitychange'));

    expect(screen.getByRole('link', { name: /Puzzle/ }).textContent).toBe(puzzle);
    expect(screen.getByRole('link', { name: 'New games are here' })).toBeVisible();
  });

  it('shows the days in a row, and when new games come once all are done', () => {
    localStorage.setItem('bentolino:daily', '{"2026-12-23":3,"2026-12-24":140}');
    localStorage.setItem(
      'bentolino:daily-done',
      '{"2026-12-24":{"word":{"label":"4/6","won":true},"puzzle":{"label":"1:23","won":true}}}'
    );
    renderToday();

    expect(screen.getByText('2 days in a row')).toBeVisible();
    expect(screen.getByText('All done. New games in 2 h 30 min.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Share' })).toBeVisible();
    expect(screen.getByRole('link', { name: /4\/6/ })).toBeVisible();
  });
});
