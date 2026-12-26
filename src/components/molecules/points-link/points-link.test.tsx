// @vitest-environment jsdom

import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { earnPoints } from '@/libraries/utilities/progress/points';

import PointsLink from './points-link';

const setup = () =>
  render(
    <I18nProvider>
      <PointsLink />
    </I18nProvider>
  );

describe('PointsLink', () => {
  beforeEach(() => window.localStorage.clear());

  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('follows the points while the page is open', () => {
    setup();
    const link = screen.getByRole('link', { name: /^Scoreboard\s*0$/ });
    expect(link).toHaveAttribute('href', expect.stringContaining('/scoreboard'));

    act(() => void earnPoints('win', { level: 'hard', slug: 'sudoku' }, '2026-12-24'));

    expect(link).toHaveAccessibleName(expect.stringMatching(/^Scoreboard\s*90$/));
  });
});
