// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import ServiceForm from './service-form';
import { SERVICE_FORM_STUB } from './service-form.stubs';

describe('ServiceForm', () => {
  it('hands over the form, without accessibility violations', async () => {
    const onSubmit = vi.fn(() => Promise.resolve());
    const { container } = render(<ServiceForm {...SERVICE_FORM_STUB} onSubmit={onSubmit} />);
    const form = container.querySelector('form') as HTMLFormElement;
    // Not cancelled would mean that the browser sends the answers itself.
    expect(fireEvent.submit(form)).toBe(false);
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith(form);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('never writes the answers into the address', () => {
    const { container } = render(<ServiceForm {...SERVICE_FORM_STUB} onSubmit={vi.fn()} />);
    expect(container.querySelector('form')).toHaveAttribute('method', 'dialog');
  });
});
