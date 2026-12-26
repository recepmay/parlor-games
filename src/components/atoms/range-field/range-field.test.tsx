// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import RangeField from './range-field';
import { RANGE_FIELD_STUB } from './range-field.stubs';

describe('RangeField', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<RangeField {...RANGE_FIELD_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('is named by its label, shown or hidden', () => {
    const { rerender } = render(<RangeField {...RANGE_FIELD_STUB} />);
    expect(screen.getByRole('slider', { name: 'Power' })).toHaveValue('50');

    rerender(<RangeField {...RANGE_FIELD_STUB} hideLabel />);
    expect(screen.getByRole('slider', { name: 'Power' })).toBeInTheDocument();
  });

  it('reports the new value as a number', () => {
    const onChange = vi.fn();
    render(<RangeField {...RANGE_FIELD_STUB} onChange={onChange} />);

    fireEvent.change(screen.getByRole('slider'), { target: { value: '70' } });

    expect(onChange).toHaveBeenCalledWith(70);
  });
});
