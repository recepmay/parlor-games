// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import ResultPanel from './result-panel';
import { RESULT_PANEL_STUB } from './result-panel.stubs';

describe('ResultPanel', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<ResultPanel {...RESULT_PANEL_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('plays again from the button', () => {
    const onPlayAgain = vi.fn();
    render(<ResultPanel {...RESULT_PANEL_STUB} onPlayAgain={onPlayAgain} />);

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }));

    expect(onPlayAgain).toHaveBeenCalledOnce();
  });
});
