// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import TableScore from './table-score';
import { TABLE_SCORE_STUB } from './table-score.stubs';

describe('TableScore', () => {
  it('shows who won how often, without accessibility violations', async () => {
    const onClear = vi.fn();

    const { container } = render(<TableScore {...TABLE_SCORE_STUB} onClear={onClear} />, {
      wrapper: I18nProvider,
    });

    expect(screen.getAllByRole('definition').map((count) => count.textContent)).toEqual([
      '3',
      '2',
      '1',
    ]);
    fireEvent.click(screen.getByRole('button', { name: 'Start at zero' }));
    expect(onClear).toHaveBeenCalledOnce();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('says what will be here before the first match', () => {
    const score = { ...TABLE_SCORE_STUB.score, draws: 0, wins: [0, 0] };
    render(<TableScore onClear={vi.fn()} score={score} />, { wrapper: I18nProvider });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText(/Counts who wins/)).toBeInTheDocument();
  });
});
