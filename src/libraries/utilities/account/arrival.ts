import type { AccountProblem } from './account-problem';

/** Somebody who opens a link from an email, or comes back from Google. */
export type Arrival =
  | { code: string; kind: 'code'; wantsPassword: boolean }
  | { kind: 'failed'; problem: AccountProblem }
  | { kind: 'link'; link: EmailLink; tokenHash: string }
  | { kind: 'nothing' };

export type EmailLink = (typeof EMAIL_LINKS)[number];

const EMAIL_LINKS = ['email', 'email_change', 'magiclink', 'recovery', 'signup'] as const;

export const NEW_PASSWORD_TARGET = 'new-password';

/** Reads the address of `/auth/`. The service writes errors behind a `?` or behind a `#`. */
export function readArrival(search: string, hash: string): Arrival {
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.replace(/^#/, ''));
  const errorCode = query.get('error_code') ?? fragment.get('error_code');

  if (errorCode === 'otp_expired') return { kind: 'failed', problem: 'linkExpired' };
  // Somebody who changed their mind at Google.
  if ([query, fragment].some((part) => part.get('error') === 'access_denied'))
    return { kind: 'failed', problem: 'cancelled' };

  if (errorCode || query.has('error') || fragment.has('error'))
    return { kind: 'failed', problem: 'unknown' };

  const tokenHash = query.get('token_hash');
  const link = EMAIL_LINKS.find((type) => type === query.get('type'));
  if (tokenHash && link) return { kind: 'link', link, tokenHash };

  const code = query.get('code');
  if (!code) return { kind: 'nothing' };

  return { code, kind: 'code', wantsPassword: query.get('to') === NEW_PASSWORD_TARGET };
}
