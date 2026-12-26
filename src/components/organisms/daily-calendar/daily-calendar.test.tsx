// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import DailyCalendar from './daily-calendar';

const renderCalendar = () =>
  render(
    <I18nProvider>
      <DailyCalendar />
    </I18nProvider>
  );

const hrefs = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'));

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date(2027, 0, 2, 12), toFake: ['Date'] });
});

afterEach(() => vi.useRealTimers());

describe('DailyCalendar', () => {
  it('starts with yesterday, and has no games for today and later', async () => {
    const { container } = renderCalendar();
    expect(hrefs()[0]).toBe('/daily/word?day=2027-01-01');
    expect(screen.getByRole('button', { name: /^Saturday,? 2 January/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Later month' })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('leads to the games of another day, and shows what was done there', () => {
    localStorage.setItem(
      'bentolino:daily-archive',
      '{"2026-12-24":{"word":{"label":"3/6","won":true}}}'
    );
    renderCalendar();
    fireEvent.click(screen.getByRole('button', { name: 'Earlier month' }));
    expect(screen.getByRole('button', { name: 'Earlier month' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /24 December, 1 of 3 finished/ }));
    expect(hrefs()).toHaveLength(3);
    expect(hrefs()[0]).toBe('/daily/word?day=2026-12-24');
    expect(screen.getByRole('link', { name: /3\/6/ })).toBeVisible();
  });
});
