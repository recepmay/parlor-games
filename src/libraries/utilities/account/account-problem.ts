import { isObject, isText } from '@/libraries/utilities/data/type-guards';

/** Everything that can go wrong with an account, as far as it makes a difference to a person. */
export type AccountProblem =
  | 'cancelled'
  | 'codeWrong'
  | 'emailInvalid'
  | 'linkExpired'
  | 'linkOtherBrowser'
  | 'notConfirmed'
  | 'offline'
  | 'passwordSame'
  | 'passwordWeak'
  | 'signInAgain'
  | 'tooMany'
  | 'unknown'
  | 'wrongPassword';

const PROBLEMS_BY_CODE: Readonly<Record<string, AccountProblem>> = {
  bad_code_verifier: 'linkOtherBrowser',
  email_address_invalid: 'emailInvalid',
  email_not_confirmed: 'notConfirmed',
  flow_state_expired: 'linkExpired',
  flow_state_not_found: 'linkExpired',
  invalid_credentials: 'wrongPassword',
  otp_expired: 'linkExpired',
  over_email_send_rate_limit: 'tooMany',
  over_request_rate_limit: 'tooMany',
  pkce_code_verifier_not_found: 'linkOtherBrowser',
  reauthentication_needed: 'signInAgain',
  same_password: 'passwordSame',
  session_expired: 'signInAgain',
  session_not_found: 'signInAgain',
  weak_password: 'passwordWeak',
};

const NETWORK_MESSAGE = /fetch|network|load failed/i;

export function problemOf(error: unknown): AccountProblem {
  if (!isObject(error) && !(error instanceof Error)) return 'unknown';
  const { code, message, name, status } = error as Record<string, unknown>;
  const known = isText(code) ? PROBLEMS_BY_CODE[code] : undefined;
  if (known) return known;
  if (name === 'AuthSessionMissingError') return 'signInAgain';
  if (name === 'AuthPKCECodeVerifierMissingError') return 'linkOtherBrowser';
  if (status === 429) return 'tooMany';
  if (name === 'AuthRetryableFetchError') return 'offline';

  return isText(message) && NETWORK_MESSAGE.test(message) ? 'offline' : 'unknown';
}

/**
 * Does something with the account service. The answer is what went wrong, or null when it went well,
 * so that no page can forget to look at it.
 */
export async function problemWhile(
  action: () => Promise<void | { error: unknown }>
): Promise<AccountProblem | null> {
  try {
    const answer = await action();

    return answer?.error ? problemOf(answer.error) : null;
  } catch (error) {
    return problemOf(error);
  }
}
