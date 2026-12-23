import type { Level } from './game';
import type { PlayerSeat, Roster } from './players';

/**
 * How an online room works.
 *
 * A room is a place people gather before they play, not a single game. It has a short invite code.
 * The person who creates it is the host and sits at `seat-1`; everyone else who enters the code is
 * a guest. The host picks a game for everyone in the room, starts it, and when it ends brings the
 * room back to the lobby to pick another. Every device runs the whole game, and only the
 * small things the people decide travel between them:
 *
 *  - Score games (`relay`): everybody plays their own run at the same time and only the final
 *    score travels.
 *  - Turn games: every move travels, and every device applies it with the same rules.
 *
 * Guests only ever talk to the host. The host repeats what a guest sends to the other guests,
 * so the people in a room never need a connection to each other.
 */

/** Everything that can cross the connection. */
export type MatchMessage =
  /** A line of chat. The host stamps the real seat before repeating it. */
  | { kind: 'chat'; seatId: string; text: string }
  /** From the host to everybody: the room is over. A connection that drops without it may come back. */
  | { kind: 'closed' }
  /**
   * From a guest, right after connecting. Somebody returning, for example after a refresh, proves
   * with the token which seat is theirs. Somebody looking for an opponent also says which game
   * they want, or null for any game.
   */
  | { kind: 'join'; name: string; token?: string; wantedGame?: null | string }
  /** From a guest who chooses to go. A guest who just vanishes is waited for. */
  | { kind: 'leave' }
  /** A move in a turn game. `payload` belongs to the game and must be plain, serialisable data. */
  | { kind: 'move'; payload: unknown; seatId: string; turn: number }
  /** To a guest the host cannot seat. */
  | { kind: 'refused'; reason: RefusalReason }
  /** From the host to everybody, whenever who is in the room or what it is doing changes. */
  | { kind: 'room'; room: Room }
  /** A score game's final score for one seat. */
  | { kind: 'score'; score: number; seatId: string }
  /**
   * From the host to one guest, right after it joins: which seat is theirs, and the secret that
   * lets them take it again.
   */
  | { kind: 'seated'; seatId: string; token?: string }
  /** From the host to everybody: the match begins. `seed` lets games that use it deal the same hand. */
  | { kind: 'start'; matchId: number; roster: Roster; seed: number };

/** What a game or a screen sends. The session adds who it comes from. */
export type MatchPayload =
  | { kind: 'chat'; text: string }
  | { kind: 'move'; payload: unknown; turn: number }
  | { kind: 'score'; score: number };

/** `other-game` is only used between people looking for an opponent. */
export type RefusalReason = 'full' | 'other-game' | 'started';

export interface Room {
  /** How many people the room holds, whatever the game. */
  capacity: number;
  code: RoomCode;
  difficulty: Level;
  /** The game the host has picked, or null while they are still choosing. */
  gameSlug: null | string;
  /** The seat that created the room, which chooses the game and starts the match. */
  hostSeatId: string;
  /** Counts the matches played in this room, so a rematch is told apart from the match before it. */
  matchId: number;
  /** How many people the picked game takes, at most and at least. */
  maxSeats: number;
  minSeats: number;
  seats: readonly RoomSeat[];
  status: RoomStatus;
}

/** Six characters from an alphabet without look-alikes, for example `K7MQ2X`. */
export type RoomCode = string;

export interface RoomSeat extends PlayerSeat {
  /** True while a player has lost their connection and may still come back. */
  isAway?: boolean;
  /** False once a player has left, or has been away for too long. */
  isConnected: boolean;
}

export type RoomStatus = 'lobby' | 'playing';
