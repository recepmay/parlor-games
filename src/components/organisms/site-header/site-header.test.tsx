// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import SiteHeader from './site-header';

describe('SiteHeader', () => {
  it('has no accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <SiteHeader />
      </I18nProvider>
    );

    expect(await axe(container)).toHaveNoViolations();
  });

  it('links back to the home page', () => {
    render(
      <I18nProvider>
        <SiteHeader />
      </I18nProvider>
    );

    expect(screen.getByRole('link', { name: 'Bentolino home' })).toHaveAttribute('href', '/');
  });
});
