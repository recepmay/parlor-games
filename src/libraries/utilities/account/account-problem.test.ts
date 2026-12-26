import { describe, expect, it } from 'vitest';

import { problemOf, problemWhile } from './account-problem';

describe('problemOf', () => {
  it.each([
    [{ code: 'invalid_credentials' }, 'wrongPassword'],
    [{ code: 'over_email_send_rate_limit' }, 'tooMany'],
    [{ status: 429 }, 'tooMany'],
    [{ name: 'AuthRetryableFetchError', status: 0 }, 'offline'],
    [{ name: 'AuthSessionMissingError' }, 'signInAgain'],
    [new TypeError('Failed to fetch'), 'offline'],
    [new TypeError('Load failed'), 'offline'],
    [new Error('Something else'), 'unknown'],
    ['a text', 'unknown'],
  ])('makes %o something to act on', (error, problem) => {
    expect(problemOf(error)).toBe(problem);
  });
});

describe('problemWhile', () => {
  it('answers with null when it went well', async () => {
    expect(await problemWhile(() => Promise.resolve({ error: null }))).toBeNull();
    expect(await problemWhile(() => Promise.resolve())).toBeNull();
  });

  it('answers with what was thrown or returned', async () => {
    expect(await problemWhile(() => Promise.reject(new TypeError('Failed to fetch')))).toBe(
      'offline'
    );
    expect(await problemWhile(() => Promise.resolve({ error: { code: 'otp_expired' } }))).toBe(
      'linkExpired'
    );
  });
});
