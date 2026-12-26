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

  it('takes the focus along when an arrow key changes the choice', () => {
    const onChange = vi.fn();
    render(<SegmentedControl {...SEGMENTED_CONTROL_STUB} onChange={onChange} />);
    const radios = screen.getAllByRole('radio');
    const chosen = radios.findIndex((radio) => radio.getAttribute('aria-checked') === 'true');
    const next = radios[(chosen + 1) % radios.length];

    fireEvent.keyDown(radios[chosen] as HTMLElement, { key: 'ArrowRight' });

    expect(onChange).toHaveBeenCalledOnce();
    expect(next).toHaveFocus();
  });

  it('becomes a dropdown when there are too many options to show as pills', () => {
    const manyOptions = ['a', 'b', 'c', 'd', 'e', 'f'].map((value) => ({
      label: value.toUpperCase(),
      value,
    }));

    render(
      <SegmentedControl label="Topic" onChange={() => undefined} options={manyOptions} value="a" />
    );

    expect(screen.getByRole('combobox', { name: 'Topic' })).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });
});
