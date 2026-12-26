import type { Session, SupabaseClient } from '@supabase/supabase-js';

import { hasAccounts } from '@/libraries/constants/account-service';
import { readStoredText, writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { isObject, isText } from '@/libraries/utilities/data/type-guards';
import { writeOwnName } from '@/libraries/utilities/progress/player-names';
import { findPicture, PICTURE_KEY } from '@/libraries/utilities/progress/profile';

import { getAccountClient, hasSession } from './account-client';
import { cleanName } from './account-form';
import {
  createProfile,
  downloadPhoto,
  type Profile,
  type ProfileDetails,
  readProfile,
  saveStoreOf,
} from './account-profile';
import { toDataAddress } from './photo-image';
import { showWaiting, startKeeping, stopKeeping } from './results-keeper';

/** Somebody who is signed in. */
export interface Account extends Profile {
  email: string;
  id: string;
  /** The photo itself, as an address that can be shown without asking the service. */
  photo: null | string;
}

export type AccountState =
  | { account: Account; status: 'signedIn' }
  | { email: string; status: 'unfinished'; suggestedName: string; userId: string }
  | { status: 'checking' }
  | { status: 'signedOut' }
  | { status: 'unreachable' };

/**
 * The account as it was last seen, so that the header can show it before the service has answered.
 * Like the session it stays out of copies of the results.
 */
export const ACCOUNT_KEY = 'bentolino-account';
const LONGEST_NAME = 16;

export const CHECKING: AccountState = { status: 'checking' };
const SIGNED_OUT: AccountState = { status: 'signedOut' };
const UNREACHABLE: AccountState = { status: 'unreachable' };

let state: AccountState = CHECKING;
let connection: Promise<SupabaseClient> | undefined;
/** The id of the person whose profile was read since the page was opened. */
let readFor: null | string = null;
/** Goes up with every change, so that a slow answer never undoes a newer one. */
let turn = 0;
const listeners = new Set<() => void>();

export const readAccountState = (): AccountState => state;

/** What the forms of the site send along with a new account. The service keeps it with the person. */
export interface SignUpDetails {
  hasAgreed: boolean;
  name: string;
}

/** Shows the account everywhere, and keeps it for the next visit. */
export function showAccount(account: Account) {
  writeStoredText(ACCOUNT_KEY, JSON.stringify(account));
  // Rooms, the scoreboard and the games take the name and the picture from here.
  writeOwnName(account.name);
  writeStoredText(PICTURE_KEY, account.picture ?? '');
  setState({ account, status: 'signedIn' });
}

/** The settings can delete or replace everything on the device. The name and the picture stay. */
export function showAccountAgain() {
  if (state.status === 'signedIn') showAccount(state.account);
}

/** After signing out, on every page and in every tab. */
export function showSignedOut() {
  turn += 1;
  readFor = null;
  stopKeeping();
  writeStoredText(ACCOUNT_KEY, '');
  setState(SIGNED_OUT);
}

export function subscribeToAccount(listener: () => void) {
  listeners.add(listener);

  return () => void listeners.delete(listener);
}

async function enter(client: SupabaseClient, session: Session, profile: Profile, ownTurn: number) {
  const { email = '', id } = session.user;
  const photo = await photoOf(client, id, profile);
  if (ownTurn !== turn) return;
  readFor = id;
  showAccount({ ...profile, ...photo, email, id });
  startKeeping(id, saveStoreOf(client, id));
}

async function photoOf(client: SupabaseClient, id: string, profile: Profile) {
  if (!profile.photoVersion) return { photo: null, photoVersion: null };
  const kept = readKeptAccount();

  if (kept?.id === id && kept.photo && kept.photoVersion === profile.photoVersion) {
    return { photo: kept.photo, photoVersion: kept.photoVersion };
  }

  try {
    const file = await downloadPhoto(client, id, profile.photoVersion);

    return { photo: await toDataAddress(file), photoVersion: profile.photoVersion };
  } catch {
    // The account works without it. The next visit tries again.
    return { photo: null, photoVersion: profile.photoVersion };
  }
}

function readKeptAccount(): Account | null {
  try {
    const kept: unknown = JSON.parse(readStoredText(ACCOUNT_KEY));
    if (!isObject(kept) || !isText(kept.id) || !isText(kept.name) || !isText(kept.email))
      return null;
    const { email, id, name, photo, photoVersion, picture } = kept;

    return {
      email,
      id,
      name,
      photo: isText(photo) && photo.startsWith('data:image/') ? photo : null,
      photoVersion: isText(photoVersion) ? photoVersion : null,
      picture: findPicture(picture),
    };
  } catch {
    return null;
  }
}

function setState(next: AccountState) {
  state = next;
  listeners.forEach((listener) => listener());
}

const firstName = (metadata: Record<string, unknown>): string => {
  const name = [metadata.name, metadata.given_name, metadata.full_name].find(isText) ?? '';

  return cleanName(name.split(' ')[0] ?? '').slice(0, LONGEST_NAME);
};

/** Connects to the service and follows what happens there, also in other tabs. */
export function connectAccount(): Promise<SupabaseClient> {
  connection ??= getAccountClient()
    .then((client) => {
      client.auth.onAuthStateChange((_, session) => {
        // The service waits for this function, so asking it something from here would never end.
        setTimeout(() => void settle(client, session));
      });

      return client;
    })
    .catch((error: unknown) => {
      connection = undefined;
      throw error;
    });

  return connection;
}

/** The last step of a new account that began at Google or with a link: a name and the age. */
export async function finishAccount(details: ProfileDetails) {
  const client = await connectAccount();
  const { data } = await client.auth.getSession();
  if (!data.session) throw new Error('Auth session missing');
  turn += 1;
  const ownTurn = turn;
  await enter(
    client,
    data.session,
    await createProfile(client, data.session.user.id, details),
    ownTurn
  );
}

/** Asks again who is signed in, after the service could not be reached. */
export async function retryAccount() {
  if (state.status !== 'signedIn') setState(CHECKING);

  try {
    const client = await connectAccount();
    const { data } = await client.auth.getSession();
    await settle(client, data.session);
  } catch {
    if (state.status === 'checking') setState(UNREACHABLE);
  }
}

/** Called once by every page. Nothing is downloaded when nobody is signed in. */
export function startAccount() {
  if (!hasAccounts || connection) return;

  if (!hasSession()) {
    if (readStoredText(ACCOUNT_KEY)) writeStoredText(ACCOUNT_KEY, '');
    setState(SIGNED_OUT);

    return;
  }

  const kept = readKeptAccount();
  if (kept) setState({ account: kept, status: 'signedIn' });

  connectAccount().catch(() => {
    if (state.status === 'checking') setState(UNREACHABLE);
  });
}

/** Works out who is signed in now, and what is still missing. */
async function settle(client: SupabaseClient, session: null | Session) {
  if (!session) {
    // Without a connection the service cannot renew the session, but it is still there.
    if (!hasSession()) showSignedOut();
    else if (state.status === 'checking') setState(UNREACHABLE);

    return;
  }

  const { user } = session;

  if (state.status === 'signedIn' && readFor === user.id) {
    const { account } = state;
    if (user.email && user.email !== account.email) showAccount({ ...account, email: user.email });

    return;
  }

  turn += 1;
  const ownTurn = turn;

  try {
    const profile = await readProfile(client);
    const metadata = user.user_metadata;
    const suggestedName = firstName(metadata);
    if (ownTurn !== turn) return;

    if (profile) {
      await enter(client, session, profile, ownTurn);
    } else if (metadata.hasAgreed === true && suggestedName) {
      const name = cleanName(String(metadata.name)).slice(0, LONGEST_NAME);
      await enter(client, session, await createProfile(client, user.id, { name }), ownTurn);
    } else {
      setState({ email: user.email ?? '', status: 'unfinished', suggestedName, userId: user.id });
    }
  } catch {
    if (ownTurn !== turn) return;
    // Somebody known goes on with what is on the device.
    showWaiting();
    window.addEventListener('online', () => void retryAccount(), { once: true });
    const kept = readKeptAccount();
    setState(kept?.id === user.id ? { account: kept, status: 'signedIn' } : UNREACHABLE);
  }
}
