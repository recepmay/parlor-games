// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import DailyTemplate from './daily-template';

const renderDaily = () =>
  render(
    <I18nProvider>
      <DailyTemplate />
    </I18nProvider>
  );

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date(2026, 11, 24, 12), toFake: ['Date'] });
});
afterEach(() => vi.useRealTimers());

describe('DailyTemplate', () => {
  it('shows the game of the day with nothing to choose, without accessibility violations', async () => {
    const { container } = renderDaily();

    expect(screen.getByRole('heading', { name: 'Falling Colors' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Daily game 2' })).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Difficulty' })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the best score of today and the days in a row', () => {
    localStorage.setItem('parlor:daily', '{"2026-12-23":3,"2026-12-24":140}');
    const { container } = renderDaily();

    expect(container).toHaveTextContent("Today's best140");
    expect(container).toHaveTextContent('Days in a row2');
  });
});
