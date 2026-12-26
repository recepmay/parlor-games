// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import ButtonLink from './button-link';
import { BUTTON_LINK_STUB } from './button-link.stubs';

describe('ButtonLink', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<ButtonLink {...BUTTON_LINK_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('links to the given page', () => {
    render(<ButtonLink {...BUTTON_LINK_STUB} />);

    expect(screen.getByRole('link', { name: 'Play' })).toHaveAttribute('href', '/games/snake-run');
  });
});
