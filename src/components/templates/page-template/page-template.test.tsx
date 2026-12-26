// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import PageTemplate from './page-template';
import { PAGE_TEMPLATE_STUB } from './page-template.stubs';

const setup = () =>
  render(
    <I18nProvider>
      <PageTemplate {...PAGE_TEMPLATE_STUB} />
    </I18nProvider>
  );

describe('PageTemplate', () => {
  it('has no accessibility violations', async () => {
    const { container } = setup();

    expect(await axe(container)).toHaveNoViolations();
  });

  it('starts with a link that skips the header', () => {
    setup();

    expect(screen.getAllByRole('link')[0]).toHaveTextContent('Skip to content');
    expect(screen.getAllByRole('link')[0]).toHaveAttribute(
      'href',
      `#${screen.getByRole('main').id}`
    );
  });

  it('shows the page content', () => {
    setup();

    expect(screen.getByText('Page content')).toBeInTheDocument();
  });
});
