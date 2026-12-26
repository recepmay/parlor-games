import { describe, expect, it } from 'vitest';

import {
  cleanName,
  isEmail,
  isEmailCode,
  isPasswordLongEnough,
  isPasswordShortEnough,
} from './account-form';

describe('what somebody types', () => {
  it('has to look like an email address', () => {
    expect(['ada@example.com', ' ada.l+games@mail.example.nl '].every(isEmail)).toBe(true);
    expect(['', 'ada', 'ada@', 'ada@example', 'a b@example.com', 'a@@b.nl'].some(isEmail)).toBe(
      false
    );
  });

  it('has to be a password of a length that the service can keep', () => {
    expect(isPasswordLongEnough('123456789')).toBe(false);
    expect(isPasswordLongEnough('1234567890')).toBe(true);
    expect(isPasswordShortEnough('x'.repeat(72))).toBe(true);
    expect(isPasswordShortEnough('😀'.repeat(19))).toBe(false);
  });

  it('has to be a code of an email', () => {
    expect(['123456', ' 12345678 '].every(isEmailCode)).toBe(true);
    expect(['', '12345', '12a456', '12345678901'].some(isEmailCode)).toBe(false);
  });

  it('is a name without tricks', () => {
    expect(cleanName('  Ada \u202E  Love\u0000 ')).toBe('Ada Love');
  });
});
