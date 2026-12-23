import type { MatchMessage, RoomCode } from '@/types/room';

import type { HostSnapshot } from './room-session';

import { parseRoomCode } from './room-code';
import { isRoom, parseMatchMessage } from './room-protocol';

/**
 * What this tab needs to return to its room after the page is refreshed. It is kept in the storage
 * of the tab, so another tab is another person, and it is gone when the tab is closed.
 */
const ROOM_KEY = 'parlor:room';
const NOTE_KEY = 'parlor:room-note';
const COUNTED_KEY = 'parlor:room-counted';

/** Nobody waits longer than this for a match to go on. */
const MAX_AGE_MILLISECONDS = 60 * 60 * 1000;

export type RoomMemory =
  | { code: RoomCode; name: string; role: 'guest'; token: string }
  | { name: string; role: 'host'; snapshot: HostSnapshot };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** True the first time a match is asked about. A finished match is played back after a refresh. */
export function countResultOnce(match: string): boolean {
  if (readItem(COUNTED_KEY) === match) return false;
  writeItem(COUNTED_KEY, match);
  return true;
}

export function forgetRoom() {
  try {
    sessionStorage.removeItem(ROOM_KEY);
    sessionStorage.removeItem(NOTE_KEY);
  } catch {
    // Nothing to do: see `readItem`.
  }
}

export function readPrivateNote(match: string): unknown {
  const value = readItem(NOTE_KEY);
  return isRecord(value) && value.match === match ? value.note : null;
}

/** The room this tab was in, unless there was none or it is too long ago. */
export function recallRoom(now: number = Date.now()): null | RoomMemory {
  const value = readItem(ROOM_KEY);
  if (!isRecord(value) || typeof value.name !== 'string') return null;
  if (typeof value.savedAt !== 'number' || now - value.savedAt > MAX_AGE_MILLISECONDS) return null;
  if (value.role === 'guest') {
    const code = parseRoomCode(String(value.code));
    return code && typeof value.token === 'string'
      ? { code, name: value.name, role: 'guest', token: value.token }
      : null;
  }
  const snapshot = value.role === 'host' ? parseSnapshot(value.snapshot) : null;
  return snapshot && { name: value.name, role: 'host', snapshot };
}

export function rememberRoom(memory: RoomMemory, now: number = Date.now()) {
  writeItem(ROOM_KEY, { ...memory, savedAt: now });
}

/** Tells the matches of all rooms apart, for what is kept on this device. */
export const matchName = (code: RoomCode, matchId: number) => `${code}:${matchId}`;

/** Something only this device may know, such as a hidden fleet. `match` names the match it is for. */
export function writePrivateNote(match: string, note: unknown) {
  writeItem(NOTE_KEY, { match, note });
}

function parseSnapshot(value: unknown): HostSnapshot | null {
  if (!isRecord(value) || !isRoom(value.room) || !Array.isArray(value.history)) return null;
  if (!isRecord(value.tokens)) return null;
  const history = value.history
    .map(parseMatchMessage)
    .filter((message): message is MatchMessage => message !== null);
  const tokens = Object.fromEntries(
    Object.entries(value.tokens).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string'
    )
  );
  return { history, room: value.room, tokens };
}

/** Storage can be full or switched off. Then a refresh simply leaves the room, as it always did. */
function readItem(key: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') as unknown;
  } catch {
    return null;
  }
}

function writeItem(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Nothing to do: see `readItem`.
  }
}
