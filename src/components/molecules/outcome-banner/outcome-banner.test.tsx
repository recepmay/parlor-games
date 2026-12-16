// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import OutcomeBanner from './outcome-banner';
import { OUTCOME_BANNER_STUB } from './outcome-banner.stubs';

describe('OutcomeBanner', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<OutcomeBanner {...OUTCOME_BANNER_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('is hidden from assistive technology because the result panel says the same', () => {
    const { container } = render(<OutcomeBanner {...OUTCOME_BANNER_STUB} />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
