// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Button from './button';
import { BUTTON_STUB } from './button.stubs';

describe('Button', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Button {...BUTTON_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
