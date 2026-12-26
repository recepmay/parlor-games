// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import ScoreBoard from './score-board';
import { SCORE_BOARD_STUB } from './score-board.stubs';

describe('ScoreBoard', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<ScoreBoard {...SCORE_BOARD_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows both sides and their scores', () => {
    render(<ScoreBoard {...SCORE_BOARD_STUB} />);

    expect(screen.getByText('You')).toBeInTheDocument();
    expect(screen.getByText('CPU')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});
