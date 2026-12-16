// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import StatusLine from './status-line';
import { STATUS_LINE_STUB } from './status-line.stubs';

describe('StatusLine', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<StatusLine {...STATUS_LINE_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
