// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
});
