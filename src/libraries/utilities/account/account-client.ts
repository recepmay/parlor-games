import type { SupabaseClient } from '@supabase/supabase-js';

import { ACCOUNT_SERVICE } from '@/libraries/constants/account-service';

/**
 * Where the browser keeps who is signed in. It does not start with `bentolino:`, so it never ends up
 * in a copy of the results that somebody saves or sends to another device.
 */
export const SESSION_KEY = 'bentolino-session';

/**
 * Runs while the page is still being read. It marks the page when somebody was signed in the last
 * time, so that the header has the right width from the start.
 */
export const SESSION_SCRIPT = `try{if(localStorage.getItem('${SESSION_KEY}'))document.documentElement.dataset.session=''}catch{}`;

let client: Promise<SupabaseClient> | undefined;

export function forgetSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage is blocked, so there was no session.
  }
}

/** The connection to the account service. Its code is only downloaded by people who use an account. */
export function getAccountClient(): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js')
    .then(({ createClient }) =>
      createClient(ACCOUNT_SERVICE.address, ACCOUNT_SERVICE.publicKey, {
        // The page `/auth/` reads the address itself, see `arrival.ts`.
        auth: { detectSessionInUrl: false, flowType: 'pkce', storageKey: SESSION_KEY },
      })
    )
    .catch((error: unknown) => {
      // Offline, for example. The next try begins again.
      client = undefined;
      throw error;
    });

  return client;
}

/** Whether somebody seems to be signed in, without asking the service. */
export function hasSession(): boolean {
  try {
    return window.localStorage.getItem(SESSION_KEY) !== null;
  } catch {
    return false;
  }
}
