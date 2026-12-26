// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import type { AccountState } from '@/libraries/utilities/account/account-state';

import { I18nProvider } from '@/libraries/contexts/i18n-context';
import * as actions from '@/libraries/utilities/account/account-actions';
import { retryAccount } from '@/libraries/utilities/account/account-state';
import { ACCOUNT_STUB } from '@/libraries/utilities/account/account.stubs';
import { openPhoto } from '@/libraries/utilities/account/photo-image';
import { saveResultsNow } from '@/libraries/utilities/account/results-keeper';

import ProfileTemplate from './profile-template';

let state: AccountState;
let savingState = 'saved';
const service = vi.hoisted(() => ({ isOpen: true }));
vi.mock('@/libraries/hooks/account/use-account', () => ({
  useAccount: () => state,
  useSavingState: () => savingState,
}));
vi.mock('@/libraries/constants/account-service', async (load) => ({
  ...(await load<object>()),
  get hasAccounts() {
    return service.isOpen;
  },
}));
vi.mock('@/libraries/utilities/account/account-state', () => ({ retryAccount: vi.fn() }));
vi.mock('@/libraries/utilities/account/results-keeper', () => ({ saveResultsNow: vi.fn() }));
vi.mock('@/libraries/utilities/account/photo-image', () => ({
  cutPhoto: vi.fn(() => Promise.resolve(new Blob(['photo']))),
  drawCrop: vi.fn(),
  LARGEST_FILE_BYTES: 1024 * 1024,
  openPhoto: vi.fn(() => Promise.resolve(document.createElement('canvas'))),
}));
vi.mock('@/libraries/utilities/account/account-actions', () => ({
  changeEmail: vi.fn(() => Promise.resolve(null)),
  completeAccount: vi.fn(() => Promise.resolve(null)),
  deleteAccount: vi.fn(() => Promise.resolve(null)),
  deletePhoto: vi.fn(() => Promise.resolve(null)),
  saveDetails: vi.fn(() => Promise.resolve(null)),
  savePhoto: vi.fn(() => Promise.resolve(null)),
  sendPasswordLink: vi.fn(() => Promise.resolve(null)),
  signOut: vi.fn(() => Promise.resolve(null)),
  wouldLoseResults: vi.fn(() => Promise.resolve(false)),
}));

const show = () => render(<ProfileTemplate />, { wrapper: I18nProvider });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const say = (text: RegExp | string) => screen.findByText(text);

const chooseFile = (file: File) =>
  fireEvent.change(document.querySelector('input[type=file]') as HTMLInputElement, {
    target: { files: [file] },
  });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  service.isOpen = true;
  savingState = 'saved';
  state = { account: ACCOUNT_STUB, status: 'signedIn' };
});

describe('ProfileTemplate', () => {
  it('shows everything of an account, without accessibility violations', async () => {
    const { container } = show();
    expect(screen.getByRole('img', { name: 'Your photo' })).toBeInTheDocument();
    expect(screen.getByText('You sign in with ada@example.com.')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('knows what to say when there is no account to show', () => {
    state = { status: 'checking' };
    const { rerender } = show();
    expect(screen.getByText('One moment…')).toBeInTheDocument();

    state = { status: 'signedOut' };
    rerender(<ProfileTemplate />);
    expect(screen.getByRole('link', { name: 'Create an account' })).toBeInTheDocument();

    state = { status: 'unreachable' };
    rerender(<ProfileTemplate />);
    press('Try again');
    expect(retryAccount).toHaveBeenCalledOnce();

    service.isOpen = false;
    rerender(<ProfileTemplate />);
    expect(screen.getByText(/Accounts are not open yet/)).toBeInTheDocument();
  });

  it('finishes an account that began at Google', async () => {
    state = {
      email: 'grace@example.com',
      status: 'unfinished',
      suggestedName: 'Grace',
      userId: '1',
    };
    show();
    press('Finish my account');
    expect(screen.getByText(/need to be 16 or older/)).toBeInTheDocument();
    expect(actions.completeAccount).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    press('Finish my account');
    await vi.waitFor(() =>
      expect(actions.completeAccount).toHaveBeenCalledWith({ name: 'Grace', picture: undefined })
    );
  });

  it('or takes it away again', () => {
    state = { email: 'grace@example.com', status: 'unfinished', suggestedName: '', userId: '1' };
    show();
    press('No thanks, delete it');
    expect(actions.deleteAccount).toHaveBeenCalledOnce();
  });

  it('saves the name and the picture', async () => {
    show();
    const field = screen.getByRole('textbox', { name: 'Your name' });
    fireEvent.change(field, { target: { value: '  ' } });
    press('Save changes');
    expect(screen.getByText('Type a name.')).toBeInTheDocument();
    fireEvent.change(field, { target: { value: ' Adele ' } });
    press('Sun');
    press('Save changes');
    expect(await say('Your changes are saved.')).toBeInTheDocument();
    expect(actions.saveDetails).toHaveBeenCalledWith({ name: 'Adele', picture: 'pic-sun' });
  });

  it('cuts out and saves a photo', async () => {
    vi.mocked(actions.savePhoto).mockResolvedValueOnce('offline');
    show();
    chooseFile(new File(['photo'], 'photo.png'));
    fireEvent.click(await screen.findByRole('button', { name: 'Save photo' }));
    // It stays open, so nobody has to begin again.
    expect(await say(/There is no connection/)).toBeInTheDocument();
    press('Save photo');
    expect(await say('Your photo is saved.')).toBeInTheDocument();
    press('Remove photo');
    expect(await say('Your photo is removed.')).toBeInTheDocument();
    chooseFile(new File(['photo'], 'photo.png'));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Save photo' })).toBeNull();
  });

  it('refuses a file that is too large or no photo', async () => {
    show();
    chooseFile(new File(['x'.repeat(1024 * 1024 + 1)], 'large.png'));
    expect(await say('This file is larger than 1 MB. Choose a smaller one.')).toBeInTheDocument();
    vi.mocked(openPhoto).mockRejectedValueOnce(new Error('no photo'));
    chooseFile(new File(['x'], 'text.png'));
    expect(await say(/cannot be opened as a photo/)).toBeInTheDocument();
  });

  it('changes the email address and the password by email', async () => {
    show();
    const field = screen.getByLabelText('New email address');
    fireEvent.change(field, { target: { value: 'ada' } });
    press('Change address');
    expect(screen.getByText(/Type an email address/)).toBeInTheDocument();
    fireEvent.change(field, { target: { value: 'ADA@example.com' } });
    press('Change address');
    expect(screen.getByText('This is the address you have now.')).toBeInTheDocument();
    fireEvent.change(field, { target: { value: 'adele@example.com' } });
    press('Change address');
    expect(await say(/The address changes after/)).toBeInTheDocument();
    press('Send me a link');
    expect(await say('The link is on its way to ada@example.com.')).toBeInTheDocument();
  });

  it('says whether the results are saved', () => {
    savingState = 'waiting';
    show();
    expect(screen.getByText(/not in your account yet/)).toBeInTheDocument();
    press('Save now');
    expect(saveResultsNow).toHaveBeenCalledOnce();
  });

  it('signs out, after a warning when something would be lost', async () => {
    vi.mocked(actions.wouldLoseResults).mockResolvedValueOnce(true).mockResolvedValueOnce(true);
    show();
    press('Sign out on every device');
    fireEvent.click(await screen.findByRole('button', { name: 'Stay signed in' }));
    expect(actions.signOut).not.toHaveBeenCalled();
    press('Sign out');
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out anyway' }));
    await vi.waitFor(() => expect(actions.signOut).toHaveBeenCalledWith('local'));
  });

  it('deletes the account only after a question', async () => {
    show();
    press('Delete my account');
    // The button is gone, so the question has the focus. And the other way around.
    expect(screen.getByRole('button', { name: 'Yes, delete my account' })).toHaveFocus();
    press('Keep it');
    expect(screen.getByRole('button', { name: 'Delete my account' })).toHaveFocus();
    press('Delete my account');
    expect(actions.deleteAccount).not.toHaveBeenCalled();
    press('Yes, delete my account');
    await vi.waitFor(() => expect(actions.deleteAccount).toHaveBeenCalledOnce());
  });

  it('says that somebody is signed out, where they are', async () => {
    const { rerender } = show();
    vi.mocked(actions.signOut).mockImplementationOnce(() => {
      state = { status: 'signedOut' };

      return Promise.resolve(null);
    });
    press('Sign out');
    const news = await say('You are signed out.');
    rerender(<ProfileTemplate />);
    expect(news.parentElement).toHaveFocus();
  });
});
