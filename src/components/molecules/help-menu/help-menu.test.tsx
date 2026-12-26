// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import HelpMenu from './help-menu';
import { HELP_MENU_STUB } from './help-menu.stubs';

describe('HelpMenu', () => {
  it('is a button that opens the help, without accessibility violations', async () => {
    const { container } = render(<HelpMenu {...HELP_MENU_STUB} />);
    const panel = container.querySelector('[popover]');
    expect(screen.getByRole('button', { name: 'How to play' })).toHaveAttribute(
      'popovertarget',
      panel?.id
    );
    expect(panel).toHaveTextContent('Make a line of four.');
    expect(await axe(container)).toHaveNoViolations();
  });
});
