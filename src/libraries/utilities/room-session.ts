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
import { createRoomCode } from './room-code';
import {
  type GuestEndpoint,
  type HostEndpoint,
  type RoomNetwork,
  RoomNetworkError,
  type RoomNetworkErrorReason,
} from './room-network';
import { CHAT_LINES_PER_WINDOW, CHAT_WINDOW_MILLISECONDS, cleanName } from './room-protocol';
import { SEAT_TONES } from './roster';

export const HOST_SEAT_ID = 'seat-1';

/** How long a guest waits for a seat after connecting. */
const SEAT_TIMEOUT_MILLISECONDS = 6000;

/** How long a seat is kept for somebody whose connection dropped during a match. */
export const AWAY_TIMEOUT_MILLISECONDS = 30_000;

/** Why a guest is no longer in the room: the host closed it, or the connection dropped. */
export type ClosedCause = 'closed' | 'lost';

const REFUSAL_ERRORS: Readonly<Record<RefusalReason, RoomNetworkErrorReason>> = {
  full: 'room-full',
  'other-game': 'other-game',
  started: 'already-started',
};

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
  /** For somebody returning: what `RoomSession.token` was, which gives them their seat back. */
  token?: string;
  /** For somebody looking for an opponent: the game they want, or null for any game. */
  wantedGame?: null | string;
}

export interface HostOptions {
  /**
   * For somebody looking for an opponent: the game to play with a guest who wants this one (null
   * means any), or null to turn the guest away. The first guest let in ends the search.
   */
  admit?: (guestWish: null | string) => GameChoice | null;
  /** How long to keep a seat for somebody who vanished. Only tests need another time. */
  awayTimeoutMilliseconds?: number;
  /** How many people the room holds. A room made to find an opponent holds two. */
  capacity: number;
  code: RoomCode;
  name: string;
  network: RoomNetwork;
  /** Called with everything that is needed to open the room again, whenever it changes. */
  onSnapshot?: (snapshot: HostSnapshot) => void;
  random?: () => number;
  /** Opens a room again as it was, for a host whose page was refreshed. */
  resume?: HostSnapshot;
}

export interface HostSnapshot {
  /** The chat, and the start, moves and scores of the match being played, in order. */
  history: readonly MatchMessage[];
  room: Room;
  /** The secret of each guest, by seat. */
  tokens: Readonly<Record<string, string>>;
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

/** Hard to guess, because whoever has it can take the seat. */
const createToken = (): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(36)).join('-');

/** Whether somebody is here right now, and not gone or on their way back. */
export const isPresent = (seat: RoomSeat): boolean => seat.isConnected && !seat.isAway;

/** Collects messages until somebody listens, so that none is lost while a screen is being opened. */
function createMessageBuffer(pending: MatchMessage[] = []) {
  const listeners: Listeners<MatchMessage> = new Set();
  return {
    push: (message: MatchMessage) => {
      if (listeners.size === 0) pending.push(message);
      else notify(listeners, message);
    },
    subscribe: (listener: (message: MatchMessage) => void) => {
      const stop = subscribeTo(listeners)(listener);
      for (const message of pending.splice(0)) listener(message);
      return stop;
    },
  };
}

const seatPosition = (seatId: string) => Number(seatId.replace('seat-', '')) - 1;

/** Opens a room as its host. Rejects with a `RoomNetworkError`, for example when the code is taken. */
export async function hostRoom(options: HostOptions): Promise<RoomSession> {
  const { capacity, code, name, network } = options;
  const { onSnapshot, resume } = options;
  const random = options.random ?? Math.random;
  const awayTimeout = options.awayTimeoutMilliseconds ?? AWAY_TIMEOUT_MILLISECONDS;
  const roomListeners: Listeners<Room> = new Set();
  const messages = createMessageBuffer(resume ? [...resume.history] : []);
  const awayTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const tokens = new Map<string, string>(Object.entries(resume?.tokens ?? {}));
  const seatByGuest = new Map<string, string>();
  const chatLimiters = new Map<string, RateLimiter>();
  // The wire is opened last, but the handlers that use it have to be written first.
  const wire: { endpoint?: HostEndpoint } = {};

  let history: MatchMessage[] = resume ? [...resume.history] : [];
  // Somebody looking for an opponent waits under a shared code until the first guest is let in.
  let admit = options.admit;
  let room: Room = resume?.room ?? {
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

  const saveSnapshot = () => onSnapshot?.({ history, room, tokens: Object.fromEntries(tokens) });

  const publishRoom = (next: Room) => {
    room = next;
    saveSnapshot();
    sendToGuests({ kind: 'room', room });
    notify(roomListeners, room);
  };

  const refuse = (guestId: string, reason: RefusalReason) => {
    wire.endpoint?.sendTo(guestId, { kind: 'refused', reason });
  };

  const updateSeat = (seatId: string, change: Partial<RoomSeat>) =>
    room.seats.map((seat) => (seat.id === seatId ? { ...seat, ...change } : seat));

  const stopWaitingFor = (seatId: string) => {
    clearTimeout(awayTimers.get(seatId));
    awayTimers.delete(seatId);
  };

  /** Somebody is gone for good. In the lobby the seat is freed, in a match it stays, marked as left. */
  const giveUpSeat = (seatId: string) => {
    stopWaitingFor(seatId);
    tokens.delete(seatId);
    publishRoom({
      ...room,
      seats:
        room.status === 'lobby'
          ? room.seats.filter((seat) => seat.id !== seatId)
          : updateSeat(seatId, { isAway: false, isConnected: false }),
    });
  };

  const waitForReturn = (seatId: string) => {
    stopWaitingFor(seatId);
    awayTimers.set(
      seatId,
      setTimeout(() => giveUpSeat(seatId), awayTimeout)
    );
  };

  /** The seat of somebody who comes back with the right token. */
  const seatToReturnTo = (token: string | undefined): RoomSeat | undefined =>
    token === undefined
      ? undefined
      : room.seats.find((seat) => seat.isConnected && tokens.get(seat.id) === token);

  const handleReturn = (guestId: string, seat: RoomSeat) => {
    stopWaitingFor(seat.id);
    // The old connection can take a while to be noticed as gone, and must not count any more.
    for (const [oldGuestId, seatId] of seatByGuest) {
      if (seatId === seat.id) seatByGuest.delete(oldGuestId);
    }
    seatByGuest.set(guestId, seat.id);
    wire.endpoint?.sendTo(guestId, {
      kind: 'seated',
      seatId: seat.id,
      token: tokens.get(seat.id),
    });
    publishRoom({ ...room, seats: updateSeat(seat.id, { isAway: false }) });
    for (const message of history) wire.endpoint?.sendTo(guestId, message);
  };

  const handleJoin = (guestId: string, message: Extract<MatchMessage, { kind: 'join' }>) => {
    const { name: guestName, token: returnToken, wantedGame: guestWish = null } = message;
    const returningSeat = seatToReturnTo(returnToken);
    if (returningSeat) return handleReturn(guestId, returningSeat);
    if (room.status === 'playing') return refuse(guestId, 'started');
    const takenPositions = new Set(room.seats.map((seat) => seatPosition(seat.id)));
    const position = Array.from({ length: capacity }, (_, index) => index).find(
      (candidate) => !takenPositions.has(candidate)
    );
    if (position === undefined) return refuse(guestId, 'full');
    if (admit) {
      const choice = admit(guestWish);
      if (!choice) return refuse(guestId, 'other-game');
      admit = undefined;
      // The waiting place is for the next pair. The room gets a code of its own, to come back to.
      room = { ...room, ...choice, code: createRoomCode(random) };
      wire.endpoint?.moveTo(room.code);
    }
    const seat = toSeat(position, uniqueName(guestName || `Player ${position + 1}`, room.seats));
    seatByGuest.set(guestId, seat.id);
    const token = createToken();
    tokens.set(seat.id, token);
    wire.endpoint?.sendTo(guestId, { kind: 'seated', seatId: seat.id, token });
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
    if (room.status === 'lobby') return giveUpSeat(seatId);
    waitForReturn(seatId);
    publishRoom({ ...room, seats: updateSeat(seatId, { isAway: true }) });
  };

  const remember = (message: MatchMessage) => {
    history = [...history, message];
    saveSnapshot();
  };

  const handleMessage = (guestId: string, message: MatchMessage) => {
    if (message.kind === 'join') return handleJoin(guestId, message);
    const seatId = seatByGuest.get(guestId);
    if (!seatId) return;
    if (message.kind === 'leave') {
      seatByGuest.delete(guestId);
      return giveUpSeat(seatId);
    }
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
      remember(checked);
      messages.push(checked);
      sendToGuests(checked, guestId);
    }
  };

  wire.endpoint = await network.host(code, {
    onGuestJoined: () => undefined,
    onGuestLeft: handleLeft,
    onMessage: handleMessage,
  });

  // Everybody was cut off when this page was refreshed, and is expected back.
  if (resume) {
    room = {
      ...room,
      seats: room.seats.map((seat) =>
        seat.id === HOST_SEAT_ID || !seat.isConnected ? seat : { ...seat, isAway: true }
      ),
    };
    for (const seat of room.seats) if (seat.isAway) waitForReturn(seat.id);
  }

  return {
    chooseGame: (choice) => {
      if (room.status !== 'lobby') return;
      publishRoom({ ...room, ...choice, gameSlug: choice.gameSlug });
    },
    isHost: true,
    leave: () => {
      for (const seatId of [...awayTimers.keys()]) stopWaitingFor(seatId);
      sendToGuests({ kind: 'closed' });
      wire.endpoint?.close();
      seatByGuest.clear();
    },
    localSeatId: HOST_SEAT_ID,
    // The host is the room: when it leaves, there is nothing left to tell it about.
    onClosed: () => () => undefined,
    onMessage: messages.subscribe,
    onRoom: (listener) => {
      listener(room);
      return subscribeTo(roomListeners)(listener);
    },
    returnToLobby: () => {
      // Only the chat goes on. Somebody who is away can still join the lobby like anybody else.
      history = history.filter((message) => message.kind === 'chat');
      publishRoom({ ...room, seats: room.seats.filter(isPresent), status: 'lobby' });
    },
    room: () => room,
    send: (payload) => {
      const message: MatchMessage = { ...payload, seatId: HOST_SEAT_ID };
      remember(message);
      sendToGuests(message);
    },
    start: () => {
      const roster: Roster = room.seats.filter(isPresent);
      if (room.gameSlug === null) return;
      if (roster.length < room.minSeats || roster.length > room.maxSeats) return;
      const matchId = room.matchId + 1;
      const seed = Math.floor(random() * 2 ** 31);
      // Seats left over from the match before are dropped, so a rematch starts with who is here.
      room = { ...room, matchId, seats: [...roster] as RoomSeat[], status: 'playing' };
      const start: MatchMessage = { kind: 'start', matchId, roster, seed };
      history = [...history.filter((message) => message.kind === 'chat'), start];
      saveSnapshot();
      sendToGuests({ kind: 'room', room });
      sendToGuests(start);
      notify(roomListeners, room);
      messages.push(start);
    },
    token: '',
  };
}

/** Joins a room by its code. Resolves once the host has given this device a seat. */
export async function joinRoom(options: GuestOptions): Promise<RoomSession> {
  const { code, name, network, wantedGame } = options;
  const roomListeners: Listeners<Room> = new Set();
  const messages = createMessageBuffer();
  const closedListeners: Listeners<ClosedCause> = new Set();
  let token = options.token ?? '';
  let isClosed = false;
  let room: Room | undefined;
  let localSeatId: string | undefined;
  let endpoint: GuestEndpoint | undefined;
  let seatTimer: ReturnType<typeof setTimeout> | undefined;

  const close = (cause: ClosedCause) => {
    if (isClosed) return;
    isClosed = true;
    notify(closedListeners, cause);
  };

  const seated = new Promise<{ room: Room; seatId: string }>((resolve, reject) => {
    network
      .join(code, {
        onClosed: () => {
          close('lost');
          reject(new RoomNetworkError('not-found'));
        },
        onMessage: (message) => {
          if (message.kind === 'refused') {
            reject(new RoomNetworkError(REFUSAL_ERRORS[message.reason]));
          } else if (message.kind === 'closed') {
            close('closed');
          } else if (message.kind === 'seated') {
            localSeatId = message.seatId;
            token = message.token ?? '';
          } else if (message.kind === 'room') {
            const isFirst = room === undefined;
            room = message.room;
            if (isFirst && localSeatId) resolve({ room: message.room, seatId: localSeatId });
            else notify(roomListeners, message.room);
          } else {
            messages.push(message);
          }
        },
      })
      .then((joined) => {
        endpoint = joined;
        // A host that never answers, such as one on an old version of the site, must not hold anybody up.
        seatTimer = setTimeout(
          () => reject(new RoomNetworkError('unavailable')),
          SEAT_TIMEOUT_MILLISECONDS
        );
        joined.send({ kind: 'join', name: cleanName(name), token: options.token, wantedGame });
      })
      .catch(reject);
  });

  const first = await seated.catch((error: unknown) => {
    clearTimeout(seatTimer);
    endpoint?.close();
    throw error;
  });
  clearTimeout(seatTimer);

  return {
    chooseGame: () => undefined,
    isHost: false,
    leave: () => {
      endpoint?.send({ kind: 'leave' });
      endpoint?.close();
    },
    localSeatId: first.seatId,
    onClosed: subscribeTo(closedListeners),
    onMessage: messages.subscribe,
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
    token,
  };
}

/** Two people can type the same name, so a later one gets a number to tell them apart. */
function uniqueName(name: string, seats: readonly RoomSeat[]): string {
  const takenNames = new Set(seats.map((seat) => seat.name));
  let candidate = name;
  for (let number = 2; takenNames.has(candidate); number += 1) candidate = `${name} ${number}`;
  return candidate;
}
