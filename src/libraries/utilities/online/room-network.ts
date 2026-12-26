import type { MatchMessage } from '@/types/room';
import type { RoomCode } from '@/types/room';

export interface GuestEndpoint {
  close: () => void;
  send: (message: MatchMessage) => void;
}

export interface GuestHandlers {
  /** The host closed the room or the connection dropped. */
  onClosed: () => void;
  onMessage: (message: MatchMessage) => void;
}

export interface HostEndpoint {
  close: () => void;
  /** Gives the code up and opens the room under another one. Whoever is here stays connected. */
  moveTo: (code: RoomCode) => void;
  sendTo: (guestId: string, message: MatchMessage) => void;
}

/** What the host hears. `guestId` is chosen by the wire and is only meaningful for the host. */
export interface HostHandlers {
  onGuestJoined: (guestId: string) => void;
  onGuestLeft: (guestId: string) => void;
  onMessage: (guestId: string, message: MatchMessage) => void;
}

export interface RoomNetwork {
  /** Tells which of these codes have a room open right now. Rejects with a `RoomNetworkError`. */
  findOpen: (codes: readonly RoomCode[]) => Promise<RoomCode[]>;
  /** Rejects with a `RoomNetworkError`. */
  host: (code: RoomCode, handlers: HostHandlers) => Promise<HostEndpoint>;
  /** Rejects with a `RoomNetworkError`. */
  join: (code: RoomCode, handlers: GuestHandlers) => Promise<GuestEndpoint>;
}

/**
 * The wire under a room: something that can open a room by its code, let others join it, and carry
 * messages in both directions. The rest of the room system only knows this interface, so the wire
 * can be changed (a peer-to-peer link today, a game server tomorrow) without touching a game.
 */
export type RoomNetworkErrorReason =
  /** The code is already used by another room that is open right now. */
  | 'already-started'
  /** A guest was turned away because every seat is taken. */
  | 'code-taken'
  /** A guest was turned away because the match has already begun. */
  | 'not-found'
  /** No room is open under this code. */
  | 'other-game'
  /** The person waiting there is looking for a different game. */
  | 'room-full'
  /** The connection could not be made, for example because there is no internet. */
  | 'unavailable';

export class RoomNetworkError extends Error {
  readonly reason: RoomNetworkErrorReason;

  constructor(reason: RoomNetworkErrorReason) {
    super(reason);
    this.name = 'RoomNetworkError';
    this.reason = reason;
  }
}
