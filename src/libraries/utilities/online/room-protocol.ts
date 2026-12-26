import type { MatchMessage, RefusalReason, Room, RoomSeat } from '@/types/room';

import { isObject, isText } from '@/libraries/utilities/data/type-guards';
import { findPicture } from '@/libraries/utilities/progress/profile';

import { parseRoomCode } from './room-code';
import { stripUnsafeCharacters } from './text-safety';

const SEAT_KINDS = ['cpu', 'human'];
const SEAT_TONES = ['cpu', 'flame', 'grape', 'mint', 'sun', 'you'];
const LEVELS = ['easy', 'hard', 'medium', 'veryEasy', 'veryHard'];
const ROOM_STATUSES = ['lobby', 'playing'];
const REFUSAL_REASONS: readonly RefusalReason[] = ['full', 'other-game', 'started'];

/** Longer than any game's name. */
const MAX_GAME_SLUG_LENGTH = 40;

/** Far more than the results of all games take. */
const MAX_RESULTS_LENGTH = 5_000_000;

/** Longer than any token the host hands out. */
const MAX_TOKEN_LENGTH = 64;

/** The longest name a player can give themselves. A longer one is cut, not refused. */
export const MAX_NAME_LENGTH = 16;

/** The longest chat line. A longer one is cut, an empty one is dropped. */
export const MAX_CHAT_LENGTH = 200;

/** At most this many chat lines in this many milliseconds, from one person. */
export const CHAT_LINES_PER_WINDOW = 6;
export const CHAT_WINDOW_MILLISECONDS = 10_000;

const readToken = (value: unknown): string | undefined =>
  isText(value) && value.length <= MAX_TOKEN_LENGTH ? value : undefined;

const isSeat = (value: unknown): value is RoomSeat =>
  isObject(value) &&
  isText(value.id) &&
  isText(value.name) &&
  typeof value.isConnected === 'boolean' &&
  (value.isAway === undefined || typeof value.isAway === 'boolean') &&
  (value.isWatching === undefined || typeof value.isWatching === 'boolean') &&
  (value.picture === undefined || isText(value.picture)) &&
  SEAT_KINDS.includes(String(value.kind)) &&
  SEAT_TONES.includes(String(value.tone));

export const isRoom = (value: unknown): value is Room =>
  isObject(value) &&
  parseRoomCode(String(value.code)) !== null &&
  (value.gameSlug === null || isText(value.gameSlug)) &&
  Number.isInteger(value.capacity) &&
  LEVELS.includes(String(value.difficulty)) &&
  isText(value.hostSeatId) &&
  (value.isBetweenStrangers === undefined || typeof value.isBetweenStrangers === 'boolean') &&
  Number.isInteger(value.matchId) &&
  Number.isInteger(value.maxSeats) &&
  Number.isInteger(value.minSeats) &&
  ROOM_STATUSES.includes(String(value.status)) &&
  Array.isArray(value.seats) &&
  value.seats.every(isSeat);

export function cleanName(name: string): string {
  return stripUnsafeCharacters(name).trim().slice(0, MAX_NAME_LENGTH);
}

/**
 * Everything that arrives from another device is untrusted: it could be from an old version of the
 * site or from somebody who is not using the site at all. Returns null for anything that is not a
 * well-formed message, and the caller ignores it.
 */
export function parseMatchMessage(data: unknown): MatchMessage | null {
  if (!isObject(data)) return null;

  switch (data.kind) {
    case 'chat': {
      const text = isText(data.text)
        ? stripUnsafeCharacters(data.text).trim().slice(0, MAX_CHAT_LENGTH)
        : '';

      return isText(data.seatId) && text ? { kind: 'chat', seatId: data.seatId, text } : null;
    }

    case 'closed':
      return { kind: 'closed' };
    case 'join':
      return isText(data.name)
        ? {
            kind: 'join',
            name: cleanName(data.name),
            picture: findPicture(data.picture),
            token: readToken(data.token),
            wantedGame: isText(data.wantedGame)
              ? data.wantedGame.slice(0, MAX_GAME_SLUG_LENGTH)
              : null,
          }
        : null;
    case 'leave':
      return { kind: 'leave' };
    case 'move':
      return isText(data.seatId) && Number.isInteger(data.turn)
        ? { kind: 'move', payload: data.payload, seatId: data.seatId, turn: Number(data.turn) }
        : null;

    case 'refused': {
      const reason = REFUSAL_REASONS.find((candidate) => candidate === data.reason);

      return reason ? { kind: 'refused', reason } : null;
    }

    case 'results':
      return isText(data.text) && data.text.length <= MAX_RESULTS_LENGTH
        ? { kind: 'results', text: data.text }
        : null;
    case 'results-asked':
      return { kind: 'results-asked' };
    case 'results-received':
      return { kind: 'results-received' };
    case 'room':
      return isRoom(data.room) ? { kind: 'room', room: data.room } : null;
    case 'score':
      return isText(data.seatId) && Number.isFinite(data.score)
        ? { kind: 'score', score: Number(data.score), seatId: data.seatId }
        : null;
    case 'seated':
      return isText(data.seatId)
        ? { kind: 'seated', seatId: data.seatId, token: readToken(data.token) }
        : null;
    case 'start':
      return Number.isInteger(data.matchId) &&
        Number.isFinite(data.seed) &&
        Array.isArray(data.roster) &&
        data.roster.every(isSeat)
        ? {
            kind: 'start',
            matchId: Number(data.matchId),
            roster: data.roster,
            seed: Number(data.seed),
          }
        : null;
    default:
      return null;
  }
}
