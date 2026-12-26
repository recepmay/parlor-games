// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import ActivityCalendar from './activity-calendar';

describe('ActivityCalendar', () => {
  it('is one picture with a sentence, and a square for each day', async () => {
    const { container } = render(
      <ActivityCalendar
        countOf={(dayKey) => (dayKey === '2026-12-25' ? 12 : 0)}
        label="You played on 1 day"
        titleOf={(dayKey) => dayKey}
        weeks={[['2026-12-14'], ['2026-12-21', '2026-12-25']]}
      />
    );

    expect(screen.getByRole('img', { name: 'You played on 1 day' })).toBeInTheDocument();
    expect(screen.getByTitle('2026-12-25').className).toMatch(/many/);
    expect(screen.getByTitle('2026-12-21').className).not.toMatch(/many|few|several/);
    expect(await axe(container)).toHaveNoViolations();
  });
});
