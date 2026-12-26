import type { Level } from '@/types/game';
import type { MatchMessage, MatchPayload, Room } from '@/types/room';

/** Why a guest is no longer in the room: the host closed it, or the connection dropped. */
export type ClosedCause = 'closed' | 'lost';

/** A game picked for the room, with how many people it takes. */
export interface GameChoice {
  difficulty: Level;
  gameSlug: string;
  maxSeats: number;
  minSeats: number;
}

/** A room as one device sees it, whether that device is the host or a guest. */
export interface RoomSession {
  /** Host only, in the lobby: picks the game everyone in the room will play. */
  chooseGame: (choice: GameChoice) => void;
  /** Whether this device created the room, and so chooses when the match starts. */
  isHost: boolean;
  /** Leaves the room. The host leaving closes it for everyone. */
  leave: () => void;
  localSeatId: string;
  /** Called once if the host closes the room or the connection drops. */
  onClosed: (listener: (cause: ClosedCause) => void) => () => void;
  /**
   * Messages from the other seats, already checked. The host's own messages are not echoed back.
   * After coming back to a match, all its messages are played first, this seat's own included.
   */
  onMessage: (listener: (message: MatchMessage) => void) => () => void;
  /** Called with the room as it is now, and again whenever it changes. */
  onRoom: (listener: (room: Room) => void) => () => void;
  /** Host only: brings the room back to the lobby, to pick another game. */
  returnToLobby: () => void;
  room: () => Room;
  send: (payload: MatchPayload) => void;
  /** Host only: begins a match, or a rematch. Does nothing unless a game is picked and the right number are here. */
  start: () => void;
  /** The secret that gives a guest this seat again. Empty for the host. */
  token: string;
}
