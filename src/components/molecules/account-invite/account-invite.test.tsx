// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { AccountState } from '@/libraries/utilities/account/account-state';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { ACCOUNT_STUB } from '@/libraries/utilities/account/account.stubs';

import AccountInvite from './account-invite';

let state: AccountState;
const service = vi.hoisted(() => ({ isOpen: true }));
vi.mock('@/libraries/hooks/account/use-account', () => ({ useAccount: () => state }));
vi.mock('@/libraries/constants/account-service', () => ({
  get hasAccounts() {
    return service.isOpen;
  },
}));

beforeEach(() => {
  service.isOpen = true;
  state = { status: 'signedOut' };
});

describe('AccountInvite', () => {
  it('leads to a new account, without accessibility violations', async () => {
    const { container } = render(<AccountInvite />, { wrapper: I18nProvider });
    expect(screen.getByRole('link')).toHaveAttribute('href', expect.stringContaining('/sign-up'));
    expect(await axe(container)).toHaveNoViolations();
  });

  it('is not there for who has an account, or while there are none', () => {
    state = { account: ACCOUNT_STUB, status: 'signedIn' };
    const { container, rerender } = render(<AccountInvite />, { wrapper: I18nProvider });
    expect(container).toBeEmptyDOMElement();
    state = { status: 'signedOut' };
    service.isOpen = false;
    rerender(<AccountInvite />);
    expect(container).toBeEmptyDOMElement();
  });
});
