import type { RefusalReason, Room, RoomCode } from '@/types/room';

import type { ClosedCause, RoomSession } from './room-session';

import { createMessageBuffer, type Listeners, notify, subscribeTo } from './room-listeners';
import {
  type GuestEndpoint,
  type RoomNetwork,
  RoomNetworkError,
  type RoomNetworkErrorReason,
} from './room-network';
import { cleanName } from './room-protocol';

/** How long a guest waits for a seat after connecting. */
const SEAT_TIMEOUT_MILLISECONDS = 6000;

const REFUSAL_ERRORS: Readonly<Record<RefusalReason, RoomNetworkErrorReason>> = {
  full: 'room-full',
  'other-game': 'other-game',
  started: 'already-started',
};

export interface GuestOptions {
  code: RoomCode;
  name: string;
  network: RoomNetwork;
  picture?: string;
  /** For somebody returning: what `RoomSession.token` was, which gives them their seat back. */
  token?: string;
  /** For somebody looking for an opponent: the game they want, or null for any game. */
  wantedGame?: null | string;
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
            // Who looked for an opponent knows that the other one is a stranger, whatever they say.
            room =
              wantedGame === undefined
                ? message.room
                : { ...message.room, isBetweenStrangers: true };
            if (isFirst && localSeatId) resolve({ room, seatId: localSeatId });
            else notify(roomListeners, room);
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
        joined.send({
          kind: 'join',
          name: cleanName(name),
          picture: options.picture,
          token: options.token,
          wantedGame,
        });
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
