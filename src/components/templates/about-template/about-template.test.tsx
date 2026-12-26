// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import AboutTemplate from './about-template';

describe('AboutTemplate', () => {
  it('explains privacy and where to report a problem, without accessibility violations', async () => {
    const { container } = render(
      <I18nProvider>
        <AboutTemplate />
      </I18nProvider>
    );

    expect(screen.getByRole('region', { name: 'Your privacy' })).toHaveTextContent('Wikipedia');
    expect(screen.getByRole('link', { name: 'Report a problem' })).toHaveAttribute(
      'href',
      expect.stringContaining('/issues/new')
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
