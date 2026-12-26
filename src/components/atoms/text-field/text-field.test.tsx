// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import TextField from './text-field';
import { TEXT_FIELD_STUB } from './text-field.stubs';

describe('TextField', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<TextField {...TEXT_FIELD_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('is named by its label, shown or hidden', () => {
    const { rerender } = render(<TextField {...TEXT_FIELD_STUB} />);
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeVisible();

    rerender(<TextField {...TEXT_FIELD_STUB} hideLabel />);
    expect(screen.getByRole('textbox', { name: 'Your answer' })).toBeInTheDocument();
  });

  it('reports the typed text', () => {
    const onChange = vi.fn();
    render(<TextField {...TEXT_FIELD_STUB} onChange={onChange} />);

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'paris' } });

    expect(onChange).toHaveBeenCalledWith('paris');
  });

  it('marks a refused answer as invalid', () => {
    render(<TextField {...TEXT_FIELD_STUB} invalid />);

    expect(screen.getByRole('textbox')).toBeInvalid();
  });
});
