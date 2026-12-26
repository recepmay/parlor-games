// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import SwitchRow from './switch-row';

describe('SwitchRow', () => {
  it('is one switch that asks for the other state', async () => {
    const handleChange = vi.fn();

    const { container } = render(
      <SwitchRow hint="For all games" isOn={false} label="Sound" onChange={handleChange} />
    );

    const control = screen.getByRole('switch', { name: /Sound/ });
    expect(control).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(control);
    expect(handleChange).toHaveBeenCalledExactlyOnceWith(true, control);
    expect(await axe(container)).toHaveNoViolations();
  });
});
