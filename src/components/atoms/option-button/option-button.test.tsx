// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import OptionButton from './option-button';
import { OPTION_BUTTON_STUB } from './option-button.stubs';

describe('OptionButton', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<OptionButton {...OPTION_BUTTON_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
