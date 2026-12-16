// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Text from './text';
import { TEXT_STUB } from './text.stubs';

describe('Text', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Text {...TEXT_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
