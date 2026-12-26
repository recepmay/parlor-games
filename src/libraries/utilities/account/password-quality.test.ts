import { describe, expect, it } from 'vitest';

import { isEasyToGuess } from './password-quality';

describe('a password that is easy to guess', () => {
  it.each([
    'aaaaaaaaaaaa',
    'abcabcabcabc',
    '1234567890',
    'qwertyuiop1234',
    'password123',
    'Welcome12345',
    'bentolino2026',
  ])('is %s', (password) => {
    expect(isEasyToGuess(password)).toBe(true);
  });

  it('is made of what others know about the person', () => {
    expect(isEasyToGuess('lovelace1815', ['Ada', 'lovelace@example.com'])).toBe(true);
    expect(isEasyToGuess('lovelace1815')).toBe(false);
  });

  it.each(['four words in a row', 'kV9#tq2!mZ', 'пароль для игры', 'my password is a poem'])(
    'is not %s',
    (password) => {
      expect(isEasyToGuess(password, ['Ada', 'ada@example.com'])).toBe(false);
    }
  );
});
