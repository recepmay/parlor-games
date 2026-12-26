import { BASE_PATH } from '@/libraries/constants/site-address';
import { writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { writeOwnName } from '@/libraries/utilities/progress/player-names';
import { PICTURE_KEY } from '@/libraries/utilities/progress/profile';

import type { ProfileDetails } from './account-profile';

import { forgetSession } from './account-client';
import { type AccountProblem, problemOf, problemWhile } from './account-problem';
import { removePhoto, updateProfile, uploadPhoto } from './account-profile';
import {
  type Account,
  connectAccount,
  finishAccount,
  readAccountState,
  showAccount,
  showSignedOut,
  type SignUpDetails,
} from './account-state';
import { type EmailLink, NEW_PASSWORD_TARGET } from './arrival';
import { toDataAddress } from './photo-image';
import { forgetSyncBase, hasUnsavedEntries, removeDeviceEntries } from './play-data-sync';
import { saveResultsNow } from './results-keeper';

/** Everything somebody can do with an account. Each answers with what went wrong, or with null. */
type Answer = Promise<AccountProblem | null>;

/** Where the service sends people back to. It has to be on its list of allowed addresses. */
const arrivalAddress = (target?: string): string =>
  `${window.location.origin}${BASE_PATH}/auth/${target ? `?to=${target}` : ''}`;

export const signUp = (email: string, password: string, name: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();
    const data: SignUpDetails = { hasAgreed: true, name };

    return client.auth.signUp({
      email,
      options: { data, emailRedirectTo: arrivalAddress() },
      password,
    });
  });

export const signIn = (email: string, password: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.signInWithPassword({ email, password });
  });

/** An email with a link that signs somebody in. It makes an account for who has none. */
export const sendSignInLink = (email: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.signInWithOtp({ email, options: { emailRedirectTo: arrivalAddress() } });
  });

/** Once more the email that confirms a new account. */
export const sendConfirmation = (email: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.resend({
      email,
      options: { emailRedirectTo: arrivalAddress() },
      type: 'signup',
    });
  });

/** Leaves the site for Google, which sends the person back to `/auth/`. */
export const signInWithGoogle = (): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.signInWithOAuth({
      // Lets people with several accounts choose one.
      options: { queryParams: { prompt: 'select_account' }, redirectTo: arrivalAddress() },
      provider: 'google',
    });
  });

export const sendPasswordLink = (email: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.resetPasswordForEmail(email, {
      redirectTo: arrivalAddress(NEW_PASSWORD_TARGET),
    });
  });

/** Trades what Google or a link brought along for a session. */
export const tradeArrivalCode = (code: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.exchangeCodeForSession(code);
  });

export const confirmLink = (tokenHash: string, link: EmailLink): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.verifyOtp({ token_hash: tokenHash, type: link });
  });

/** The code of an email, typed by somebody who reads their email on another device. */
export async function confirmCode(email: string, code: string, link: 'email' | 'recovery'): Answer {
  const problem = await problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.verifyOtp({ email, token: code, type: link });
  });

  return problem === 'linkExpired' ? 'codeWrong' : problem;
}

/** Whoever knew the old password is signed out everywhere else. */
export const changePassword = (password: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    const answer = await client.auth.updateUser({ password });
    if (!answer.error) await client.auth.signOut({ scope: 'others' });

    return answer;
  });

/** The address only changes after the links in the emails were opened. */
export const changeEmail = (email: string): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.updateUser({ email }, { emailRedirectTo: arrivalAddress() });
  });

export const completeAccount = (details: ProfileDetails): Answer =>
  problemWhile(() => finishAccount(details));

/** Changes something of the account that is shown, and shows it when the service has it. */
const changeAccount = (
  change: (
    client: Awaited<ReturnType<typeof connectAccount>>,
    account: Account
  ) => Promise<Partial<Account>>
): Answer =>
  problemWhile(async () => {
    const client = await connectAccount();
    const before = readAccountState();
    if (before.status !== 'signedIn') return { error: { code: 'session_not_found' } };
    const changes = await change(client, before.account);
    const now = readAccountState();
    // Signed out in the meantime, in another tab.
    if (now.status === 'signedIn' && now.account.id === before.account.id)
      showAccount({ ...now.account, ...changes });

    return undefined;
  });

export const saveDetails = (details: ProfileDetails): Answer =>
  changeAccount(async (client, { id }) => {
    await updateProfile(client, id, details);

    return { name: details.name, picture: details.picture };
  });

export const savePhoto = (photo: Blob): Answer =>
  changeAccount(async (client, { id }) => ({
    photo: await toDataAddress(photo),
    photoVersion: await uploadPhoto(client, id, photo),
  }));

export const deletePhoto = (): Answer =>
  changeAccount(async (client, { id }) => {
    await removePhoto(client, id);

    return { photo: null, photoVersion: null };
  });

/** Whether something would be lost by signing out now. Tries to save it first. */
export const wouldLoseResults = async (): Promise<boolean> =>
  !(await saveResultsNow()) && hasUnsavedEntries();

/** Deletes the person and everything the service has about them. The results on this device stay. */
export async function deleteAccount(): Answer {
  try {
    const client = await connectAccount();
    const { data } = await client.auth.getSession();
    if (!data.session) return 'signInAgain';
    // Before the account, because afterwards nobody is allowed to.
    await removeAnyPhoto();
    await client.rpc('delete_own_account').throwOnError();
    await client.auth.signOut({ scope: 'local' });
  } catch (error) {
    return problemOf(error);
  }

  forgetSyncBase();
  leaveDevice();

  return null;
}

/**
 * Signs out, here or on every device. The results of the person leave this device, because somebody
 * else may use it next.
 */
export async function signOut(scope: 'global' | 'local'): Answer {
  const problem = await problemWhile(async () => {
    const client = await connectAccount();

    return client.auth.signOut({ scope });
  });

  // Here it always works. Only the other devices need the service.
  if (problem && scope === 'global') return problem;
  leaveDevice();
  removeDeviceEntries();
  writeOwnName('');
  writeStoredText(PICTURE_KEY, '');

  return null;
}

function leaveDevice() {
  forgetSession();
  showSignedOut();
}

async function removeAnyPhoto() {
  const state = readAccountState();
  if (state.status !== 'signedIn' || !state.account.photoVersion) return;
  await removePhoto(await connectAccount(), state.account.id);
}
