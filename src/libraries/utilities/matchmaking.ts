import type { RoomCode } from '@/types/room';

import { ROOM_CODE_ALPHABET } from './room-code';

/**
 * Finding an opponent without a server. A person who is looking opens a room at a code everybody
 * can work out, and a person who arrives later looks for it there first. Codes are made from a
 * "bucket" (the game both want, or `any`) and a slot number, so several pairs can wait at once.
 * The codes have the same shape as invite codes, so the room is the same room.
 */
export const QUEUE_SLOTS = 6;
const QUEUE_PREFIX = 'Q';
const BUCKET_LENGTH = 3;

/** Everybody who wants any game waits in the same place. */
export const ANY_GAME_BUCKET = 'any';

/** What a person who wants this game, or any game, waits for. */
export function bucketFor(gameSlug: null | string): string {
  return gameSlug ?? ANY_GAME_BUCKET;
}

/** The code of one waiting place: `Q`, three letters for the bucket, two for the slot. */
export function queueCodeFor(bucket: string, slot: number): RoomCode {
  const slotLetters = `${ROOM_CODE_ALPHABET[Math.floor(slot / ROOM_CODE_ALPHABET.length)]}${ROOM_CODE_ALPHABET[slot % ROOM_CODE_ALPHABET.length]}`;
  return `${QUEUE_PREFIX}${fingerprint(bucket)}${slotLetters}`;
}

/** A short, steady fingerprint of a bucket name, written with the letters codes are made of. */
function fingerprint(bucket: string): string {
  let hash = 2166136261;
  for (const character of bucket) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  let letters = '';
  for (let position = 0; position < BUCKET_LENGTH; position += 1) {
    letters += ROOM_CODE_ALPHABET[hash % ROOM_CODE_ALPHABET.length];
    hash = Math.floor(hash / ROOM_CODE_ALPHABET.length);
  }
  return letters;
}
