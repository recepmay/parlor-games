// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import PlayerModePicker from './player-mode-picker';
import { PLAYER_MODE_PICKER_STUB } from './player-mode-picker.stubs';

describe('PlayerModePicker', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<PlayerModePicker {...PLAYER_MODE_PICKER_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('is a radio group with the chosen mode checked and the others out of the tab order', () => {
    render(<PlayerModePicker {...PLAYER_MODE_PICKER_STUB} value="local" />);

    expect(screen.getByRole('radiogroup', { name: 'Mode' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByRole('radio', { name: /Two players/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Two players/ })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('radio', { name: /Solo/ })).toHaveAttribute('tabindex', '-1');
  });

  it('shows what each mode is next to its name', () => {
    render(<PlayerModePicker {...PLAYER_MODE_PICKER_STUB} />);

    expect(screen.getByText('Three or more take turns')).toBeInTheDocument();
  });

  it('reports a click and moves with the arrow keys, wrapping round', () => {
    const onChange = vi.fn();
    render(<PlayerModePicker {...PLAYER_MODE_PICKER_STUB} onChange={onChange} value="party" />);

    fireEvent.click(screen.getByRole('radio', { name: /Versus CPU/ }));
    expect(onChange).toHaveBeenLastCalledWith('cpu');

    fireEvent.keyDown(screen.getByRole('radio', { name: /Party/ }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('solo');

    fireEvent.keyDown(screen.getByRole('radio', { name: /Party/ }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('local');
  });

  it('takes the focus along with the arrow keys', () => {
    render(<PlayerModePicker {...PLAYER_MODE_PICKER_STUB} value="solo" />);
    const solo = screen.getByRole('radio', { name: /Solo/ });
    solo.focus();

    fireEvent.keyDown(solo, { key: 'ArrowRight' });

    expect(screen.getByRole('radio', { name: /Versus CPU/ })).toHaveFocus();
  });
});
