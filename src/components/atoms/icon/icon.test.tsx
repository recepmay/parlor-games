// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import Icon from './icon';
import { ICON_STUB } from './icon.stubs';

describe('Icon', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<Icon {...ICON_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
