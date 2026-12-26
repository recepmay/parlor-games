// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { AccountState } from '@/libraries/utilities/account/account-state';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import { ACCOUNT_STUB } from '@/libraries/utilities/account/account.stubs';

import AccountLink from './account-link';

let state: AccountState;
vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('@/libraries/hooks/account/use-account', () => ({ useAccount: () => state }));

beforeEach(() => {
  state = { status: 'signedOut' };
});

describe('AccountLink', () => {
  it('leads to the page to sign in, without accessibility violations', async () => {
    const { container } = render(<AccountLink />, { wrapper: I18nProvider });
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      expect.stringContaining('/sign-in')
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows who is signed in, and leads to their profile', () => {
    state = { account: ACCOUNT_STUB, status: 'signedIn' };
    const { container } = render(<AccountLink />, { wrapper: I18nProvider });
    expect(screen.getByRole('link', { name: 'Your profile' })).toHaveAttribute(
      'href',
      expect.stringContaining('/profile')
    );
    expect(container.querySelector('img')).toHaveAttribute('src', ACCOUNT_STUB.photo);
  });
});
