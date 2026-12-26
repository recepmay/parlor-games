// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import DailyCards from './daily-cards';
import { DAILY_CARDS_STUB } from './daily-cards.stubs';

describe('DailyCards', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<DailyCards {...DAILY_CARDS_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the result of a finished game and marks the one being played', () => {
    render(<DailyCards {...DAILY_CARDS_STUB} />);

    expect(screen.getByRole('link', { name: /Five Letters 4\/6|Five Letters4\/6/ })).toBeVisible();
    expect(screen.getByRole('link', { name: /Kings/ })).toHaveAttribute('aria-current', 'page');
  });
});
