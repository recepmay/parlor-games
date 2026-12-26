// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import PageSection from './page-section';
import { PAGE_SECTION_STUB } from './page-section.stubs';

describe('PageSection', () => {
  it('is a region named by its title, without accessibility violations', async () => {
    const { container } = render(<PageSection {...PAGE_SECTION_STUB} />);
    expect(screen.getByRole('region', { name: 'Sounds' })).toHaveTextContent('A switch');
    expect(await axe(container)).toHaveNoViolations();
  });
});
