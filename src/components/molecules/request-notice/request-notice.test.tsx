// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { I18nProvider } from '@/libraries/contexts/i18n-context';

import RequestNotice from './request-notice';
import { REQUEST_NOTICE_STUB } from './request-notice.stubs';

describe('RequestNotice', () => {
  it('says that it is done, or what went wrong, without accessibility violations', async () => {
    const { container, rerender } = render(<RequestNotice {...REQUEST_NOTICE_STUB} />, {
      wrapper: I18nProvider,
    });

    expect(screen.getByRole('status')).toHaveTextContent('Saved.');
    rerender(<RequestNotice {...REQUEST_NOTICE_STUB} problem="offline" />);
    expect(screen.getByRole('status')).toHaveTextContent('There is no connection.');
    expect(await axe(container)).toHaveNoViolations();
  });
});
