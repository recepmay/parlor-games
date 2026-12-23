import { describe, expect, it } from 'vitest';

import { createRoomCode, parseRoomCode, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from './room-code';

describe('room codes', () => {
  it('has no look-alike characters in its alphabet', () => {
    for (const character of '01ILO') expect(ROOM_CODE_ALPHABET).not.toContain(character);
  });

  it('creates a code of the right length from the alphabet', () => {
    for (let round = 0; round < 50; round++) {
      const code = createRoomCode();
      expect(code).toHaveLength(ROOM_CODE_LENGTH);
      expect([...code].every((character) => ROOM_CODE_ALPHABET.includes(character))).toBe(true);
    }
  });

  it('creates the same code from the same randomness', () => {
    expect(createRoomCode(() => 0)).toBe('AAAAAA');
  });

  it('reads what a person typed: case, spaces and dashes do not matter', () => {
    expect(parseRoomCode('k7mq2x')).toBe('K7MQ2X');
    expect(parseRoomCode(' K7M-Q2X ')).toBe('K7MQ2X');
  });

  it('rejects text that cannot be a code', () => {
    expect(parseRoomCode('K7MQ2')).toBeNull();
    expect(parseRoomCode('K7MQ2XX')).toBeNull();
    expect(parseRoomCode('K7MQ20')).toBeNull();
    expect(parseRoomCode('')).toBeNull();
  });
});
