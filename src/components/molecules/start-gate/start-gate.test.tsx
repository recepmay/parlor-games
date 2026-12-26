// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import StartGate from './start-gate';
import { START_GATE_STUB } from './start-gate.stubs';

describe('StartGate', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<StartGate {...START_GATE_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts from the button over the play area', () => {
    const onStart = vi.fn();
    render(<StartGate {...START_GATE_STUB} onStart={onStart} />);

    fireEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(onStart).toHaveBeenCalledOnce();
  });

  it('shows only the play area once the player has started', () => {
    render(<StartGate {...START_GATE_STUB} isWaiting={false} />);

    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });
});
