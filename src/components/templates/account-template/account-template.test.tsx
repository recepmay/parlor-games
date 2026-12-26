// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { AccountState } from '@/libraries/utilities/account/account-state';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import * as actions from '@/libraries/utilities/account/account-actions';
import { ACCOUNT_STUB } from '@/libraries/utilities/account/account.stubs';

import AccountTemplate, { type AccountView } from './account-template';

let state: AccountState;
const service = vi.hoisted(() => ({ isOpen: true }));
const replace = vi.fn();
const push = vi.fn();
const router = { push, replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/libraries/hooks/account/use-account', () => ({ useAccount: () => state }));
vi.mock('@/libraries/constants/account-service', async (load) => ({
  ...(await load<object>()),
  get hasAccounts() {
    return service.isOpen;
  },
}));
vi.mock('@/libraries/utilities/account/account-actions', () => ({
  changePassword: vi.fn(() => Promise.resolve(null)),
  confirmCode: vi.fn(() => Promise.resolve(null)),
  confirmLink: vi.fn(() => Promise.resolve(null)),
  sendConfirmation: vi.fn(() => Promise.resolve(null)),
  sendPasswordLink: vi.fn(() => Promise.resolve(null)),
  sendSignInLink: vi.fn(() => Promise.resolve(null)),
  signIn: vi.fn(() => Promise.resolve(null)),
  signInWithGoogle: vi.fn(() => Promise.resolve(null)),
  signUp: vi.fn(() => Promise.resolve(null)),
  tradeArrivalCode: vi.fn(() => Promise.resolve(null)),
}));

const show = (view: AccountView) =>
  render(<AccountTemplate view={view} />, { wrapper: I18nProvider });

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

/** The next email can only be asked for after a minute. */
const sendAgain = async () => {
  const button = await screen.findByRole('button', { name: 'Send it again' });
  expect(button).toBeDisabled();
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  expect(button).toBeEnabled();
  fireEvent.click(button);
  expect(await screen.findByText('Sent again.')).toBeInTheDocument();
  expect(button).toBeDisabled();
};

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  sessionStorage.clear();
  vi.clearAllMocks();
  localStorage.clear();
  service.isOpen = true;
  state = { status: 'signedOut' };
  window.history.replaceState(null, '', '/');
});

afterEach(() => void vi.useRealTimers());

describe('AccountTemplate', () => {
  it.each<AccountView>(['signIn', 'signUp', 'forgot', 'newPasswordPage', 'arrival'])(
    'has no accessibility violations on the page %s',
    async (view) => {
      const { container } = show(view);
      expect(await axe(container)).toHaveNoViolations();
    }
  );

  it('says so while there are no accounts', () => {
    service.isOpen = false;
    show('signIn');
    expect(screen.getByText(/Accounts are not open yet/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('has nothing to offer to somebody who is signed in', () => {
    state = { account: ACCOUNT_STUB, status: 'signedIn' };
    show('signIn');
    expect(replace).toHaveBeenCalledWith('/profile/');
  });
});

describe('signing in', () => {
  it('asks for what is missing before it asks the service', () => {
    show('signIn');
    press('Sign in');
    expect(screen.getByLabelText('Email address')).toHaveFocus();
    expect(screen.getByText('Type your password.')).toBeInTheDocument();
    expect(actions.signIn).not.toHaveBeenCalled();
  });

  it('offers the email once more to who did not confirm the address', async () => {
    vi.mocked(actions.signIn).mockResolvedValueOnce('notConfirmed');
    show('signIn');
    type('Email address', ' ada@example.com ');
    type('Password', 'secret');
    press('Sign in');
    fireEvent.click(await screen.findByRole('button', { name: 'Send the email again' }));
    expect(await screen.findByText(/We sent a link to ada@example.com/)).toBeInTheDocument();
    expect(actions.signIn).toHaveBeenCalledWith('ada@example.com', 'secret');
    await sendAgain();
    expect(actions.sendConfirmation).toHaveBeenCalledTimes(2);
    press('Use another address');
    expect(screen.getByLabelText('Email address')).toHaveValue('ada@example.com');
  });

  it('works with a link instead of a password', async () => {
    show('signIn');
    press('Email me a link instead');
    expect(screen.queryByLabelText('Password')).toBeNull();
    type('Email address', 'ada@example.com');
    press('Send me a link');
    expect(await screen.findByText(/Open it to sign in/)).toBeInTheDocument();
    await sendAgain();
    expect(actions.sendSignInLink).toHaveBeenCalledTimes(2);
  });

  it('works with Google, and says when it does not', async () => {
    vi.mocked(actions.signInWithGoogle).mockResolvedValueOnce('offline');
    show('signIn');
    press('Continue with Google');
    expect(await screen.findByText(/There is no connection/)).toBeInTheDocument();
  });
});

describe('an email with a code', () => {
  const askForLink = async () => {
    show('signIn');
    press('Email me a link instead');
    type('Email address', 'ada@example.com');
    press('Send me a link');
    await screen.findByRole('heading', { level: 1, name: 'Check your email' });
  };

  it('is for who reads their email on another device', async () => {
    await askForLink();
    vi.mocked(actions.confirmCode).mockResolvedValueOnce('codeWrong');
    type('Code from the email', '12');
    press('Continue');
    expect(screen.getByLabelText('Code from the email')).toHaveFocus();
    expect(actions.confirmCode).not.toHaveBeenCalled();
    type('Code from the email', ' 123456 ');
    press('Continue');
    expect(await screen.findByText(/This code is not right/)).toBeInTheDocument();
    expect(actions.confirmCode).toHaveBeenCalledWith('ada@example.com', '123456', 'email');
  });

  it('has no accessibility violations', async () => {
    vi.useRealTimers();
    const { container } = show('forgot');
    type('Email address', 'ada@example.com');
    press('Send me a link');
    await screen.findByLabelText('Code from the email');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('also opens the page for a new password', async () => {
    show('forgot');
    type('Email address', 'ada@example.com');
    press('Send me a link');
    await screen.findByLabelText('Code from the email');
    type('Code from the email', '123456');
    press('Continue');
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/new-password/'));
    expect(actions.confirmCode).toHaveBeenCalledWith('ada@example.com', '123456', 'recovery');
  });
});

describe('signing up', () => {
  it('takes the name of who plays here already, and needs the age', async () => {
    localStorage.setItem('bentolino:player-names', '["Ada"]');
    show('signUp');
    type('Email address', 'ada@example.com');
    type('Password', 'four words in a row');
    press('Create account');
    expect(screen.getByRole('checkbox')).toHaveFocus();
    expect(actions.signUp).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    press('Create account');
    expect(await screen.findByText(/Open it to confirm your address/)).toBeInTheDocument();
    expect(actions.signUp).toHaveBeenCalledWith('ada@example.com', 'four words in a row', 'Ada');
    await sendAgain();
    press('Use another address');
    expect(screen.getByLabelText('Password')).toHaveValue('four words in a row');
  });

  it('refuses a password that is too short or too long', () => {
    show('signUp');
    type('Password', 'short');
    press('Create account');
    expect(screen.getByText('Use at least 10 characters.')).toBeInTheDocument();
    type('Password', 'x'.repeat(80));
    press('Create account');
    expect(screen.getByText(/This password is too long/)).toBeInTheDocument();
  });
});

describe('a forgotten password', () => {
  it('is replaced with a link', async () => {
    show('forgot');
    press('Send me a link');
    expect(screen.getByLabelText('Email address')).toBeInvalid();
    type('Email address', 'ada@example.com');
    press('Send me a link');
    expect(await screen.findByText(/If there is an account/)).toBeInTheDocument();
    await sendAgain();
    press('Use another address');
    expect(screen.getByLabelText('Email address')).toBeInTheDocument();
  });

  it('is chosen by who came with the link', async () => {
    state = { account: ACCOUNT_STUB, status: 'signedIn' };
    vi.mocked(actions.changePassword).mockResolvedValueOnce('passwordSame');
    show('newPasswordPage');
    press('Save password');
    expect(screen.getByLabelText('New password')).toBeInvalid();
    type('New password', 'five words in a row');
    press('Save password');
    expect(await screen.findByText(/This is the password you have now/)).toBeInTheDocument();
    press('Save password');
    expect(
      await screen.findByText('Your new password is saved. Other devices are signed out.')
    ).toBeInTheDocument();
  });

  it('waits until it is known who is there', () => {
    state = { status: 'checking' };
    show('newPasswordPage');
    expect(screen.getByText('One moment…')).toBeInTheDocument();
  });
});

describe('an arrival', () => {
  it.each([
    ['recovery', /choose a new password/, '/new-password/'],
    ['email', /you are signed in/, '/profile/'],
    ['email_change', /confirm this email address/, '/profile/'],
  ])('with a link of the kind %s asks for one click', async (link, question, target) => {
    localStorage.setItem('bentolino-session', '{}');
    state = { account: ACCOUNT_STUB, status: 'signedIn' };
    window.history.replaceState(null, '', `/auth/?token_hash=abc&type=${link}`);
    show('arrival');
    expect(screen.getByText(question)).toBeInTheDocument();
    // What opens the account does not stay in the history of the browser.
    expect(window.location.search).toBe('');
    expect(actions.confirmLink).not.toHaveBeenCalled();
    press('Continue');
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith(target));
    expect(actions.confirmLink).toHaveBeenCalledWith('abc', link);
  });

  it('with half of a change of address asks for the other half', async () => {
    window.history.replaceState(null, '', '/auth/?token_hash=abc&type=email_change');
    show('arrival');
    press('Continue');
    expect(await screen.findByText(/your other address as well/)).toBeInTheDocument();
  });

  it('with a code goes on by itself', async () => {
    localStorage.setItem('bentolino-session', '{}');
    window.history.replaceState(null, '', '/auth/?to=new-password&code=abc');
    show('arrival');
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/new-password/'));
    expect(actions.tradeArrivalCode).toHaveBeenCalledExactlyOnceWith('abc');
  });

  it('goes back to where somebody was, unless they are new', async () => {
    localStorage.setItem('bentolino-session', '{}');
    sessionStorage.setItem('bentolino-return', '/games/nim/');
    state = { account: ACCOUNT_STUB, status: 'signedIn' };
    window.history.replaceState(null, '', '/auth/?code=abc');
    const { unmount } = show('arrival');
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/games/nim/'));
    unmount();

    state = { email: 'bo@example.com', status: 'unfinished', suggestedName: '', userId: '1' };
    window.history.replaceState(null, '', '/auth/?code=abc');
    show('arrival');
    await vi.waitFor(() => expect(replace).toHaveBeenLastCalledWith('/profile/'));
  });

  it('says so when somebody stopped at Google', () => {
    window.history.replaceState(null, '', '/auth/?error=access_denied');
    show('arrival');
    expect(screen.getByText(/Signing in was stopped/)).toBeInTheDocument();
  });

  it('says what is wrong with a link', async () => {
    window.history.replaceState(null, '', '/auth/#error=x&error_code=otp_expired');
    show('arrival');
    expect(screen.getByText(/This link was used before/)).toBeInTheDocument();
  });
});
