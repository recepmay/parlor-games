import type { Level } from '@/types/game';
import type { Roster } from '@/types/players';
import type {
  MatchMessage,
  MatchPayload,
  RefusalReason,
  Room,
  RoomCode,
  RoomSeat,
} from '@/types/room';

import { createRateLimiter, type RateLimiter } from './rate-limiter';
import {
  type GuestEndpoint,
  type HostEndpoint,
  type RoomNetwork,
  RoomNetworkError,
} from './room-network';
import { CHAT_LINES_PER_WINDOW, CHAT_WINDOW_MILLISECONDS, cleanName } from './room-protocol';
import { SEAT_TONES } from './roster';

export const HOST_SEAT_ID = 'seat-1';

/** A game picked for the room, with how many people it takes. */
export interface GameChoice {
  difficulty: Level;
  gameSlug: string;
  maxSeats: number;
  minSeats: number;
}

export interface GuestOptions {
  code: RoomCode;
  name: string;
  network: RoomNetwork;
}

export interface HostOptions {
  /** How many people the room holds. A room made to find an opponent holds two. */
  capacity: number;
  code: RoomCode;
  name: string;
  network: RoomNetwork;
  random?: () => number;
}

export interface RoomSession {
  /** Host only, in the lobby: picks the game everyone in the room will play. */
  chooseGame: (choice: GameChoice) => void;
  /** Whether this device created the room, and so chooses when the match starts. */
  isHost: boolean;
  /** Leaves the room. The host leaving closes it for everyone. */
  leave: () => void;
  localSeatId: string;
  /** Called once if the host closes the room or the connection drops. */
  onClosed: (listener: () => void) => () => void;
  /** Messages from the other seats, already checked. The host's own messages are not echoed back. */
  onMessage: (listener: (message: MatchMessage) => void) => () => void;
  /** Called with the room as it is now, and again whenever it changes. */
  onRoom: (listener: (room: Room) => void) => () => void;
  /** Host only: brings the room back to the lobby, to pick another game. */
  returnToLobby: () => void;
  room: () => Room;
  send: (payload: MatchPayload) => void;
  /** Host only: begins a match, or a rematch. Does nothing unless a game is picked and the right number are here. */
  start: () => void;
}

type Listeners<Value> = Set<(value: Value) => void>;

const notify = <Value>(listeners: Listeners<Value>, value: Value) => {
  for (const listener of listeners) listener(value);
};

const subscribeTo =
  <Value>(listeners: Listeners<Value>) =>
  (listener: (value: Value) => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

function toSeat(position: number, name: string): RoomSeat {
  return {
    id: `seat-${position + 1}`,
    isConnected: true,
    kind: 'human',
    name,
    tone: SEAT_TONES[position] ?? 'mint',
  };
}

const seatPosition = (seatId: string) => Number(seatId.replace('seat-', '')) - 1;

export async function hostRoom(options: HostOptions): Promise<RoomSession> {
  const { capacity, code, name, network } = options;
  const random = options.random ?? Math.random;
  const roomListeners: Listeners<Room> = new Set();
  const messageListeners: Listeners<MatchMessage> = new Set();
  const seatByGuest = new Map<string, string>();
  const chatLimiters = new Map<string, RateLimiter>();
  // The wire is opened last, but the handlers that use it have to be written first.
  const wire: { endpoint?: HostEndpoint } = {};

  let room: Room = {
    capacity,
    code,
    difficulty: 'medium',
    gameSlug: null,
    hostSeatId: HOST_SEAT_ID,
    matchId: 0,
    maxSeats: capacity,
    minSeats: 2,
    seats: [toSeat(0, cleanName(name))],
    status: 'lobby',
  };

  const sendToGuests = (message: MatchMessage, exceptGuestId?: string) => {
    for (const guestId of seatByGuest.keys()) {
      if (guestId !== exceptGuestId) wire.endpoint?.sendTo(guestId, message);
    }
  };

  const publishRoom = (next: Room) => {
    room = next;
    sendToGuests({ kind: 'room', room });
    notify(roomListeners, room);
  };

  const refuse = (guestId: string, reason: RefusalReason) => {
    wire.endpoint?.sendTo(guestId, { kind: 'refused', reason });
  };

  const updateSeat = (seatId: string, change: Partial<RoomSeat>) =>
    room.seats.map((seat) => (seat.id === seatId ? { ...seat, ...change } : seat));

  const handleJoin = (guestId: string, guestName: string) => {
    if (room.status === 'playing') return refuse(guestId, 'started');
    const takenPositions = new Set(room.seats.map((seat) => seatPosition(seat.id)));
    const position = Array.from({ length: capacity }, (_, index) => index).find(
      (candidate) => !takenPositions.has(candidate)
    );
    if (position === undefined) return refuse(guestId, 'full');
    const seat = toSeat(position, uniqueName(guestName || `Player ${position + 1}`, room.seats));
    seatByGuest.set(guestId, seat.id);
    wire.endpoint?.sendTo(guestId, { kind: 'seated', seatId: seat.id });
    publishRoom({
      ...room,
      seats: [...room.seats, seat].sort(
        (first, second) => seatPosition(first.id) - seatPosition(second.id)
      ),
    });
  };

  const handleLeft = (guestId: string) => {
    const seatId = seatByGuest.get(guestId);
    if (!seatId) return;
    seatByGuest.delete(guestId);
    // In the lobby the seat is simply freed. During a match it stays, shown as disconnected.
    publishRoom({
      ...room,
      seats:
        room.status === 'lobby'
          ? room.seats.filter((seat) => seat.id !== seatId)
          : updateSeat(seatId, { isConnected: false }),
    });
  };

  const handleMessage = (guestId: string, message: MatchMessage) => {
    if (message.kind === 'join') return handleJoin(guestId, message.name);
    const seatId = seatByGuest.get(guestId);
    if (!seatId) return;
    // One person cannot flood the room: lines over the limit are dropped.
    if (message.kind === 'chat') {
      const limiter =
        chatLimiters.get(seatId) ??
        createRateLimiter(CHAT_LINES_PER_WINDOW, CHAT_WINDOW_MILLISECONDS);
      chatLimiters.set(seatId, limiter);
      if (!limiter.tryTake()) return;
    }
    // A guest can only speak for its own seat, whatever the message claims.
    if (message.kind === 'move' || message.kind === 'score' || message.kind === 'chat') {
      const checked: MatchMessage = { ...message, seatId };
      notify(messageListeners, checked);
      sendToGuests(checked, guestId);
    }
  };

  wire.endpoint = await network.host(code, {
    onGuestJoined: () => undefined,
    onGuestLeft: handleLeft,
    onMessage: handleMessage,
  });

  return {
    chooseGame: (choice) => {
      if (room.status !== 'lobby') return;
      publishRoom({ ...room, ...choice, gameSlug: choice.gameSlug });
    },
    isHost: true,
    leave: () => {
      wire.endpoint?.close();
      seatByGuest.clear();
    },
    localSeatId: HOST_SEAT_ID,
    // The host is the room: when it leaves, there is nothing left to tell it about.
    onClosed: () => () => undefined,
    onMessage: subscribeTo(messageListeners),
    onRoom: (listener) => {
      listener(room);
      return subscribeTo(roomListeners)(listener);
    },
    returnToLobby: () => {
      publishRoom({
        ...room,
        seats: room.seats.filter((seat) => seat.isConnected),
        status: 'lobby',
      });
    },
    room: () => room,
    send: (payload) => {
      sendToGuests({ ...payload, seatId: HOST_SEAT_ID });
    },
    start: () => {
      const roster: Roster = room.seats.filter((seat) => seat.isConnected);
      if (room.gameSlug === null) return;
      if (roster.length < room.minSeats || roster.length > room.maxSeats) return;
      const matchId = room.matchId + 1;
      const seed = Math.floor(random() * 2 ** 31);
      // Seats left over from the match before are dropped, so a rematch starts with who is here.
      room = { ...room, matchId, seats: [...roster] as RoomSeat[], status: 'playing' };
      const start: MatchMessage = { kind: 'start', matchId, roster, seed };
      sendToGuests({ kind: 'room', room });
      sendToGuests(start);
      notify(roomListeners, room);
      notify(messageListeners, start);
    },
  };
}

/** Joins a room by its code. Resolves once the host has given this device a seat. */
export async function joinRoom(options: GuestOptions): Promise<RoomSession> {
  const { code, name, network } = options;
  const roomListeners: Listeners<Room> = new Set();
  const messageListeners: Listeners<MatchMessage> = new Set();
  const closedListeners: Listeners<undefined> = new Set();
  let room: Room | undefined;
  let localSeatId: string | undefined;
  let endpoint: GuestEndpoint | undefined;

  const seated = new Promise<{ room: Room; seatId: string }>((resolve, reject) => {
    network
      .join(code, {
        onClosed: () => {
          notify(closedListeners, undefined);
          reject(new RoomNetworkError('not-found'));
        },
        onMessage: (message) => {
          if (message.kind === 'refused') {
            reject(
              new RoomNetworkError(message.reason === 'full' ? 'room-full' : 'already-started')
            );
          } else if (message.kind === 'seated') {
            localSeatId = message.seatId;
          } else if (message.kind === 'room') {
            const isFirst = room === undefined;
            room = message.room;
            if (isFirst && localSeatId) resolve({ room: message.room, seatId: localSeatId });
            else notify(roomListeners, message.room);
          } else {
            notify(messageListeners, message);
          }
        },
      })
      .then((joined) => {
        endpoint = joined;
        joined.send({ kind: 'join', name: cleanName(name) });
      })
      .catch(reject);
  });

  const first = await seated.catch((error: unknown) => {
    endpoint?.close();
    throw error;
  });

  return {
    chooseGame: () => undefined,
    isHost: false,
    leave: () => endpoint?.close(),
    localSeatId: first.seatId,
    onClosed: subscribeTo(closedListeners) as RoomSession['onClosed'],
    onMessage: subscribeTo(messageListeners),
    onRoom: (listener) => {
      listener(room ?? first.room);
      return subscribeTo(roomListeners)(listener);
    },
    returnToLobby: () => undefined,
    room: () => room ?? first.room,
    send: (payload) => {
      endpoint?.send({ ...payload, seatId: first.seatId });
    },
    start: () => undefined,
  };
}

/** Opens a room as its host. Rejects with a `RoomNetworkError`, for example when the code is taken. */
/** Two people can type the same name, so a later one gets a number to tell them apart. */
function uniqueName(name: string, seats: readonly RoomSeat[]): string {
  const takenNames = new Set(seats.map((seat) => seat.name));
  let candidate = name;
  for (let number = 2; takenNames.has(candidate); number += 1) candidate = `${name} ${number}`;
  return candidate;
}
