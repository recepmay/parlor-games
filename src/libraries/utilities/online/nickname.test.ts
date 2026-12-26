import { describe, expect, it } from 'vitest';

import { createNickname } from './nickname';

describe('createNickname', () => {
  it('joins an adjective and an animal', () => {
    expect(createNickname(() => 0)).toBe('Swift Llama');
  });

  it('stays inside its lists for the largest random number', () => {
    expect(createNickname(() => 0.999999)).toBe('Merry Lynx');
  });
});
