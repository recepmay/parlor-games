// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Keycap from './keycap';
import { KEYCAP_STUB } from './keycap.stubs';

describe('Keycap', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Keycap {...KEYCAP_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
