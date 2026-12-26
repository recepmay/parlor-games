// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Chip from './chip';
import { CHIP_STUB } from './chip.stubs';

describe('Chip', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Chip {...CHIP_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
