import { describe, expect, it } from 'vitest';

import { readArrival } from './arrival';

describe('readArrival', () => {
  it('knows a link from an email', () => {
    expect(readArrival('?token_hash=abc&type=recovery', '')).toEqual({
      kind: 'link',
      link: 'recovery',
      tokenHash: 'abc',
    });

    expect(readArrival('?token_hash=abc&type=other', '')).toEqual({ kind: 'nothing' });
  });

  it('knows a code, and what it was asked for', () => {
    expect(readArrival('?code=abc', '')).toEqual({
      code: 'abc',
      kind: 'code',
      wantsPassword: false,
    });
    expect(readArrival('?to=new-password&code=abc', '')).toMatchObject({ wantsPassword: true });
  });

  it('knows what went wrong, wherever the service writes it', () => {
    expect(readArrival('', '#error=access_denied&error_code=otp_expired')).toEqual({
      kind: 'failed',
      problem: 'linkExpired',
    });

    expect(readArrival('?error=access_denied', '')).toEqual({
      kind: 'failed',
      problem: 'cancelled',
    });
    expect(readArrival('?error=server_error', '')).toEqual({ kind: 'failed', problem: 'unknown' });
    expect(readArrival('', '')).toEqual({ kind: 'nothing' });
  });
});
