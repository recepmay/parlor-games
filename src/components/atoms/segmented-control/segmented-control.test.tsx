// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import SegmentedControl from './segmented-control';
import { SEGMENTED_CONTROL_STUB } from './segmented-control.stubs';

describe('SegmentedControl', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<SegmentedControl {...SEGMENTED_CONTROL_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('reports the chosen option', () => {
    const onChange = vi.fn();
    render(<SegmentedControl {...SEGMENTED_CONTROL_STUB} onChange={onChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Hard' }));

    expect(onChange).toHaveBeenCalledWith('hard');
  });
});
