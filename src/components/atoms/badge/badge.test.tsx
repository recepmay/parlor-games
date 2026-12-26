// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Badge from './badge';
import { BADGE_STUB } from './badge.stubs';

describe('Badge', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Badge {...BADGE_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
