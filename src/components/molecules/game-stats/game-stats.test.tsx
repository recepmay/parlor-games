// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import GameStats from './game-stats';

describe('GameStats', () => {
  it('names every number, without accessibility violations', async () => {
    const { container } = render(
      <GameStats
        labels={{ draw: 'Drawn', lose: 'Lost', win: 'Won' }}
        record={{ draw: 1, lose: 2, win: 3 }}
      />
    );

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Won',
      'Lost',
      'Drawn',
    ]);
    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual([
      '3',
      '2',
      '1',
    ]);
    expect(await axe(container)).toHaveNoViolations();
  });
});
