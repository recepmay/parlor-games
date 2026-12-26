// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import Select from './select';
import { SELECT_STUB } from './select.stubs';

describe('Select', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Select {...SELECT_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('is named by its label', () => {
    render(<Select {...SELECT_STUB} />);

    expect(screen.getByRole('combobox', { name: 'Topic' })).toHaveValue('science');
  });

  it('reports the chosen option', () => {
    const onChange = vi.fn();
    render(<Select {...SELECT_STUB} onChange={onChange} />);

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'sport' } });

    expect(onChange).toHaveBeenCalledWith('sport');
  });
});
