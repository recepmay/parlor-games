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

  it('plays again with Enter while the panel itself has the focus, but not with a held key', () => {
    const onPlayAgain = vi.fn();
    render(<ResultPanel {...RESULT_PANEL_STUB} onPlayAgain={onPlayAgain} />);
    const panel = document.activeElement as HTMLElement;

    fireEvent.keyDown(panel, { key: 'Enter', repeat: true });
    expect(onPlayAgain).not.toHaveBeenCalled();

    fireEvent.keyDown(panel, { key: 'Enter' });
    expect(onPlayAgain).toHaveBeenCalledOnce();
  });

  it('leads on to another page when a run can be played only once', () => {
    render(
      <ResultPanel
        {...RESULT_PANEL_STUB}
        moreActions={[{ href: '/daily/puzzle/', icon: 'daily', label: 'Next: Kings' }]}
        onPlayAgain={undefined}
      />
    );

    expect(screen.queryByRole('button', { name: 'Play again' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Next: Kings' })).toBeInTheDocument();
  });
});
