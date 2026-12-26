// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import StandingsList from './standings-list';
import { STANDINGS_LIST_STUB } from './standings-list.stubs';

describe('StandingsList', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<StandingsList {...STANDINGS_LIST_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('lists every player with their rank and score, best first', () => {
    render(<StandingsList {...STANDINGS_LIST_STUB} />);

    const rows = within(screen.getByRole('list', { name: 'Final ranking' })).getAllByRole(
      'listitem'
    );

    expect(rows.map((row) => row.textContent)).toEqual(['1Ada120', '1Cem120', '3Bo80']);
  });
});
