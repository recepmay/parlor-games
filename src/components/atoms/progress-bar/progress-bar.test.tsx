// @vitest-environment jsdom

import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import ProgressBar from './progress-bar';
import { PROGRESS_BAR_STUB } from './progress-bar.stubs';

describe('ProgressBar', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<ProgressBar {...PROGRESS_BAR_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('never gets longer than its track', () => {
    const { container } = render(<ProgressBar value={3} />);

    expect((container.firstElementChild as HTMLElement).style.getPropertyValue('--share')).toBe(
      '1'
    );
  });
});
