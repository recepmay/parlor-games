// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import SiteHeader from './site-header';

describe('SiteHeader', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<SiteHeader />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('links back to the home page', () => {
    render(<SiteHeader />);

    expect(screen.getByRole('link', { name: 'Parlor home' })).toHaveAttribute('href', '/');
  });
});
