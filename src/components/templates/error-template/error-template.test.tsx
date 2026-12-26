// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import ErrorTemplate from './error-template';

describe('ErrorTemplate', () => {
  it('explains the problem and offers a way to try again and a way out', async () => {
    const onRetry = vi.fn();

    const { container } = render(
      <I18nProvider>
        <ErrorTemplate onRetry={onRetry} />
      </I18nProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Reload the page' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Back to all games' })).toHaveAttribute('href', '/');
    expect(await axe(container)).toHaveNoViolations();
  });
});
