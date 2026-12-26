import { afterEach, describe, expect, it } from 'vitest';

import type { MatchMessage, Room } from '@/types/room';

import type { RoomNetwork } from './room-network';
import type { RoomSession } from './room-session';

import { type HostOptions, hostRoom, type HostSnapshot } from './host-room';
import { type GuestOptions, joinRoom } from './join-room';
import { broadcastRoomNetwork } from './room-network-broadcast';

const AWAY_TIMEOUT_MILLISECONDS = 250;
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const opened: RoomSession[] = [];
let codeCounter = 0;
const freshCode = () => `BACK${CODE_LETTERS[codeCounter]}${CODE_LETTERS[codeCounter++]}`;
const wait = (milliseconds = 30) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** The tabs of one browser, where a tab can also vanish without a word, as when it is refreshed. */
function createNetwork(): { drop: () => void; network: RoomNetwork } {
  const closers: Array<() => void> = [];

  return {
    drop: () => {
      for (const close of closers) close();
    },
    network: {
      ...broadcastRoomNetwork,
      host: async (code, handlers) => {
        const endpoint = await broadcastRoomNetwork.host(code, handlers);
        closers.push(endpoint.close);

        return endpoint;
      },
      join: async (code, handlers) => {
        const endpoint = await broadcastRoomNetwork.join(code, handlers);
        closers.push(endpoint.close);

        return endpoint;
      },
    },
  };
}

async function enterRoom(code: string, options: Partial<GuestOptions> = {}) {
  const line = createNetwork();
  const session = await joinRoom({ code, name: 'Bo', network: line.network, ...options });
  opened.push(session);

  return { drop: line.drop, session };
}

function listenTo(session: RoomSession): MatchMessage[] {
  const heard: MatchMessage[] = [];
  session.onMessage((message) => heard.push(message));

  return heard;
}

async function openRoom(code: string, options: Partial<HostOptions> = {}) {
  const line = createNetwork();
  const snapshots: HostSnapshot[] = [];

  const session = await hostRoom({
    awayTimeoutMilliseconds: AWAY_TIMEOUT_MILLISECONDS,
    capacity: 3,
    code,
    name: 'Ada',
    network: line.network,
    onSnapshot: (snapshot) => snapshots.push(snapshot),
    ...options,
  });

  if (!options.resume) {
    session.chooseGame({
      difficulty: 'medium',
      gameSlug: 'four-in-a-row',
      maxSeats: 2,
      minSeats: 2,
    });
  }

  opened.push(session);

  return { drop: line.drop, session, snapshots };
}

const move = (column: number) => ({ kind: 'move', payload: { column }, turn: 0 }) as const;
const seatOf = (room: Room, seatId: string) => room.seats.find((seat) => seat.id === seatId);

afterEach(() => {
  for (const session of opened.splice(0)) session.leave();
});

describe('coming back to a room', () => {
  it('keeps a seat for a while when a guest vanishes during a match', async () => {
    const code = freshCode();
    const { session: host } = await openRoom(code);
    const guest = await enterRoom(code);
    host.start();
    await wait();

    guest.drop();
    await wait();
    expect(seatOf(host.room(), 'seat-2')).toMatchObject({ isAway: true, isConnected: true });

    await wait(AWAY_TIMEOUT_MILLISECONDS);
    expect(seatOf(host.room(), 'seat-2')).toMatchObject({ isAway: false, isConnected: false });
  });

  it('gives a returning guest their seat and plays the match back', async () => {
    const code = freshCode();
    const { session: host } = await openRoom(code);
    const guest = await enterRoom(code);
    host.start();
    host.send(move(3));
    await wait();
    guest.session.send(move(4));
    await wait();
    guest.drop();
    await wait();
    host.send({ kind: 'chat', text: 'where are you?' });

    const back = await enterRoom(code, { token: guest.session.token });
    const heard = listenTo(back.session);
    await wait();

    expect(back.session.localSeatId).toBe('seat-2');
    expect(seatOf(host.room(), 'seat-2')).toMatchObject({ isAway: false, isConnected: true });
    expect(heard.map((message) => message.kind)).toEqual(['start', 'move', 'move', 'chat']);
    expect(heard[2]).toMatchObject({ payload: { column: 4 }, seatId: 'seat-2' });
  });

  it('is not fooled by the old connection of a guest who is already back', async () => {
    const code = freshCode();
    const { session: host } = await openRoom(code);
    const guest = await enterRoom(code);
    host.start();
    await wait();
    await enterRoom(code, { token: guest.session.token });
    await wait();

    guest.drop();
    await wait();

    expect(seatOf(host.room(), 'seat-2')).toMatchObject({ isAway: false, isConnected: true });
  });

  it('only lets somebody without the right token watch, and keeps the seat for its owner', async () => {
    const code = freshCode();
    const { session: host } = await openRoom(code);
    const guest = await enterRoom(code);
    host.start();
    await wait();
    guest.drop();
    await wait();

    const stranger = await enterRoom(code, { token: 'guessed' });
    expect(stranger.session.localSeatId).not.toBe('seat-2');
    expect(seatOf(host.room(), stranger.session.localSeatId)?.isWatching).toBe(true);
    expect(seatOf(host.room(), 'seat-2')).toMatchObject({ isAway: true, isConnected: true });

    const owner = await enterRoom(code, { token: guest.session.token });
    expect(owner.session.localSeatId).toBe('seat-2');
  });

  it('does not wait for a guest who chose to leave', async () => {
    const code = freshCode();
    const { session: host } = await openRoom(code);
    const guest = await enterRoom(code);
    host.start();
    await wait();

    guest.session.leave();
    await wait();

    expect(seatOf(host.room(), 'seat-2')).toMatchObject({ isConnected: false });
    const { session: returned } = await enterRoom(code, { token: guest.session.token });
    expect(seatOf(host.room(), returned.localSeatId)?.isWatching).toBe(true);
  });

  it('tells guests whether the host closed the room or just vanished', async () => {
    const firstCode = freshCode();
    const { session: leavingHost } = await openRoom(firstCode);
    const { session: firstGuest } = await enterRoom(firstCode);
    const secondCode = freshCode();
    const vanishingHost = await openRoom(secondCode);
    const { session: secondGuest } = await enterRoom(secondCode);
    const causes: string[] = [];
    firstGuest.onClosed((cause) => causes.push(`first ${cause}`));
    secondGuest.onClosed((cause) => causes.push(`second ${cause}`));

    leavingHost.leave();
    await wait();
    vanishingHost.drop();
    await wait();

    expect(causes).toEqual(['first closed', 'second lost']);
  });

  it('opens the room again for a host who comes back, with the match and the seats', async () => {
    const code = freshCode();
    const host = await openRoom(code);
    const guest = await enterRoom(code);
    host.session.start();
    host.session.send(move(3));
    await wait();
    guest.session.send(move(4));
    await wait();
    host.drop();
    const saved = host.snapshots.at(-1);

    const { session: hostAgain } = await openRoom(code, { resume: saved });
    const heardByHost = listenTo(hostAgain);
    expect(heardByHost.map((message) => message.kind)).toEqual(['start', 'move', 'move']);
    expect(seatOf(hostAgain.room(), 'seat-2')?.isAway).toBe(true);

    const back = await enterRoom(code, { token: guest.session.token });
    const heardByGuest = listenTo(back.session);
    await wait();
    expect(seatOf(hostAgain.room(), 'seat-2')?.isAway).toBe(false);
    expect(heardByGuest).toHaveLength(3);
  });

  it('starts a rematch without somebody who is away', async () => {
    const code = freshCode();
    const { session: host } = await openRoom(code);
    const guest = await enterRoom(code);
    host.start();
    await wait();
    guest.drop();
    await wait();

    host.start();

    expect(host.room().matchId).toBe(1);
  });
});
