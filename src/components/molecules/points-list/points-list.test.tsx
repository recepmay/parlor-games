// @vitest-environment jsdom

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import PointsList from './points-list';
import { POINTS_LIST_STUB } from './points-list.stubs';

describe('PointsList', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<PointsList {...POINTS_LIST_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows every name with its points, and a link only where there is one', () => {
    render(<PointsList {...POINTS_LIST_STUB} />);

    expect(screen.getAllByRole('listitem').map((entry) => entry.textContent)).toEqual([
      'Words120',
      'Nim60',
    ]);
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });
});
