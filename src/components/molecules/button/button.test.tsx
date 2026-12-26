// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import Button from './button';
import { BUTTON_STUB } from './button.stubs';

describe('Button', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Button {...BUTTON_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('does nothing while it is busy, but keeps the focus', () => {
    const onClick = vi.fn();
    render(<Button {...BUTTON_STUB} isBusy onClick={onClick} />);
    const button = screen.getByRole('button');
    button.focus();
    expect(fireEvent.click(button)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });
});
