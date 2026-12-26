import type { Roster } from '@/types/players';
import type { MatchMessage, RefusalReason, Room, RoomCode, RoomSeat } from '@/types/room';

import type { HostEndpoint, RoomNetwork } from './room-network';
import type { GameChoice, RoomSession } from './room-session';

import { createRateLimiter, type RateLimiter } from './rate-limiter';
import { createRoomCode } from './room-code';
import { createMessageBuffer, type Listeners, notify, subscribeTo } from './room-listeners';
import { CHAT_LINES_PER_WINDOW, CHAT_WINDOW_MILLISECONDS, cleanName } from './room-protocol';
import { HOST_SEAT_ID, isPresent, lineUp, seatPosition, toSeat, uniqueName } from './room-seats';

/** How long a seat is kept for somebody whose connection dropped during a match. */
const AWAY_TIMEOUT_MILLISECONDS = 30_000;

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
  picture?: string;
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

/** Hard to guess, because whoever has it can take the seat. */
const createToken = (): string =>
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) => part.toString(36)).join('-');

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
    // Only somebody who waits for an opponent chooses whom to let in.
    ...(options.admit && { isBetweenStrangers: true }),
    matchId: 0,
    maxSeats: capacity,
    minSeats: 2,
    seats: [toSeat(0, cleanName(name), options.picture)],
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

  const isWatcher = (seatId: string) =>
    room.seats.some((seat) => seat.id === seatId && seat.isWatching === true);

  /** Somebody is gone for good. The seat is freed, but that of a player in a match stays, marked as left. */
  const giveUpSeat = (seatId: string) => {
    stopWaitingFor(seatId);
    tokens.delete(seatId);
    publishRoom({
      ...room,
      seats:
        room.status === 'lobby' || isWatcher(seatId)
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
    const { name: guestName, picture, token: returnToken, wantedGame: guestWish = null } = message;
    const returningSeat = seatToReturnTo(returnToken);
    if (returningSeat) return handleReturn(guestId, returningSeat);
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

    const seat = toSeat(
      position,
      uniqueName(guestName || `Player ${position + 1}`, room.seats),
      picture
    );

    seatByGuest.set(guestId, seat.id);
    const token = createToken();
    tokens.set(seat.id, token);
    wire.endpoint?.sendTo(guestId, { kind: 'seated', seatId: seat.id, token });
    const isWatching = room.status === 'playing';
    publishRoom({
      ...room,
      seats: [...room.seats, { ...seat, ...(isWatching && { isWatching }) }].sort(
        (first, second) => seatPosition(first.id) - seatPosition(second.id)
      ),
    });
    if (isWatching) for (const past of history) wire.endpoint?.sendTo(guestId, past);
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

    if (message.kind !== 'chat' && room.status === 'playing' && isWatcher(seatId)) return;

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
      if (room.gameSlug === null) return;
      const { players, watchers } = lineUp(room);
      if (players.length < room.minSeats) return;
      const roster: Roster = players.map((seat) => ({ ...seat, isWatching: false }));
      const matchId = room.matchId + 1;
      const seed = Math.floor(random() * 2 ** 31);
      // Seats left over from the match before are dropped, so a rematch starts with who is here.
      room = {
        ...room,
        matchId,
        seats: [
          ...(roster as RoomSeat[]),
          ...watchers.map((seat) => ({ ...seat, isWatching: true })),
        ].sort((first, second) => seatPosition(first.id) - seatPosition(second.id)),
        status: 'playing',
      };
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
