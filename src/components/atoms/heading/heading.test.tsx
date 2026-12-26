// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Heading from './heading';
import { HEADING_STUB } from './heading.stubs';

describe('Heading', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Heading {...HEADING_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
