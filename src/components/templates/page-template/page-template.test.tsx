// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import PageTemplate from './page-template';
import { PAGE_TEMPLATE_STUB } from './page-template.stubs';

describe('PageTemplate', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(<PageTemplate {...PAGE_TEMPLATE_STUB} />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the page content', () => {
    render(<PageTemplate {...PAGE_TEMPLATE_STUB} />);

    expect(screen.getByText('Page content')).toBeInTheDocument();
  });
});
