import type { RoomCode } from '@/types/room';

/** No 0, O, 1, I or L, which are easy to mix up when a code is read out or typed from a phone. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;

/** A new invite code. `random` is injectable so a test can control it. */
export function createRoomCode(random: () => number = Math.random): RoomCode {
  return Array.from(
    { length: ROOM_CODE_LENGTH },
    () => ROOM_CODE_ALPHABET[Math.floor(random() * ROOM_CODE_ALPHABET.length)]
  ).join('');
}

/** Cleans what a person typed or pasted: spaces and dashes go and letters are capitalised. Null when it cannot be a code. */
export function parseRoomCode(input: string): null | RoomCode {
  const cleaned = input.toUpperCase().replace(/[\s-]/g, '');

  return cleaned.length === ROOM_CODE_LENGTH && [...cleaned].every(isCodeCharacter)
    ? cleaned
    : null;
}

const isCodeCharacter = (character: string): boolean => ROOM_CODE_ALPHABET.includes(character);
