// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import TimerBar from './timer-bar';
import { TIMER_BAR_STUB } from './timer-bar.stubs';

describe('TimerBar', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<TimerBar {...TIMER_BAR_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
