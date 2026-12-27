// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import OutcomeToast from './outcome-toast';
import { OUTCOME_TOAST_STUB } from './outcome-toast.stubs';

describe('OutcomeToast', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<OutcomeToast {...OUTCOME_TOAST_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('is hidden from assistive technology because the result panel says the same', () => {
    const { container } = render(<OutcomeToast {...OUTCOME_TOAST_STUB} />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the title and the score line', () => {
    const { getByText } = render(<OutcomeToast {...OUTCOME_TOAST_STUB} />);

    expect(getByText('You won!')).toBeInTheDocument();
    expect(getByText('2 – 1')).toBeInTheDocument();
  });

  it('makes room for a result that comes close while the page is scrolled', () => {
    const place = document.createElement('div');
    const result = place.appendChild(document.createElement('section'));

    const resultAt = (top: number) =>
      vi.spyOn(result, 'getBoundingClientRect').mockReturnValue(new DOMRect(-10, top, 300, 100));

    resultAt(500);

    const { container } = render(
      <OutcomeToast {...OUTCOME_TOAST_STUB} besideRef={{ current: place }} />
    );

    const message = container.firstElementChild as HTMLElement;
    expect(message.style.insetBlockStart).toBe('');
    resultAt(-50);
    fireEvent.scroll(window);
    expect(message.style.insetBlockStart).toBe('50px');
    resultAt(500);
    fireEvent.scroll(window);
    expect(message.style.insetBlockStart).toBe('');
  });
});
