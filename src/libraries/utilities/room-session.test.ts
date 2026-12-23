import { afterEach, describe, expect, it } from 'vitest';

import type { MatchMessage } from '@/types/room';

import { RoomNetworkError } from './room-network';
import { broadcastRoomNetwork } from './room-network-broadcast';
import { hostRoom, joinRoom, type RoomSession } from './room-session';

const opened: RoomSession[] = [];
let codeCounter = 0;
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ';
const freshCode = () => `TEST${CODE_LETTERS[codeCounter]}${CODE_LETTERS[codeCounter++]}`;

const open = async (code: string, overrides: { maxSeats?: number; minSeats?: number } = {}) => {
  const session = await hostRoom({
    capacity: overrides.maxSeats ?? 3,
    code,
    name: 'Ada',
    network: broadcastRoomNetwork,
  });
  session.chooseGame({
    difficulty: 'medium',
    gameSlug: 'flappy-bird',
    maxSeats: overrides.maxSeats ?? 3,
    minSeats: overrides.minSeats ?? 2,
  });
  opened.push(session);
  return session;
};

const join = async (code: string, name: string) => {
  const session = await joinRoom({ code, name, network: broadcastRoomNetwork });
  opened.push(session);
  return session;
};

const wait = (milliseconds = 30) => new Promise((resolve) => setTimeout(resolve, milliseconds));

afterEach(() => {
  for (const session of opened.splice(0)) session.leave();
});

describe('room session', () => {
  it('seats the host first and each guest after, and tells everyone', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Bo');
    const cem = await join(code, 'Cem');
    await wait();

    expect(host.localSeatId).toBe('seat-1');
    expect(boris.localSeatId).toBe('seat-2');
    expect(cem.localSeatId).toBe('seat-3');
    expect(host.room().seats.map((seat) => seat.name)).toEqual(['Ada', 'Bo', 'Cem']);
    expect(cem.room().seats).toHaveLength(3);
  });

  it('refuses a guest when every seat is taken', async () => {
    const code = freshCode();
    await open(code, { maxSeats: 2 });
    await join(code, 'Bo');

    await expect(join(code, 'Cem')).rejects.toMatchObject({ reason: 'room-full' });
  });

  it('reports a code nobody has opened', async () => {
    await expect(join('NOBODY', 'Bo')).rejects.toBeInstanceOf(RoomNetworkError);
  });

  it('does not open two rooms under one code', async () => {
    const code = freshCode();
    await open(code);

    await expect(open(code)).rejects.toMatchObject({ reason: 'code-taken' });
  });

  it('starts a match for everyone with the same roster and seed', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Bo');
    const hostHeard: MatchMessage[] = [];
    const guestHeard: MatchMessage[] = [];
    host.onMessage((message) => hostHeard.push(message));
    boris.onMessage((message) => guestHeard.push(message));

    host.start();
    await wait();

    const hostStart = hostHeard.find((message) => message.kind === 'start');
    const guestStart = guestHeard.find((message) => message.kind === 'start');
    expect(hostStart).toBeDefined();
    expect(guestStart).toEqual(hostStart);
    expect(boris.room().status).toBe('playing');
  });

  it('repeats a chat line to everybody, with the real seat stamped on it', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Boris');
    const cem = await join(code, 'Cem');
    await wait();
    const heardByHost: unknown[] = [];
    const heardByCem: unknown[] = [];
    host.onMessage((message) => heardByHost.push(message));
    cem.onMessage((message) => heardByCem.push(message));

    boris.send({ kind: 'chat', text: 'hello' });
    await wait();

    const expected = { kind: 'chat', seatId: boris.localSeatId, text: 'hello' };
    expect(heardByHost).toContainEqual(expected);
    expect(heardByCem).toContainEqual(expected);
  });

  it('drops chat lines from somebody who sends too many', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Boris');
    await wait();
    const heard: unknown[] = [];
    host.onMessage((message) => message.kind === 'chat' && heard.push(message));

    for (let line = 0; line < 20; line += 1) boris.send({ kind: 'chat', text: `line ${line}` });
    await wait();

    expect(heard).toHaveLength(6);
  });

  it('tells two people with the same name apart', async () => {
    const code = freshCode();
    const host = await open(code);
    await join(code, 'Ada');
    await wait();

    expect(host.room().seats.map((seat) => seat.name)).toEqual(['Ada', 'Ada 2']);
  });

  it('does not start before a game is picked', async () => {
    const code = freshCode();
    const host = await hostRoom({ capacity: 3, code, name: 'Ada', network: broadcastRoomNetwork });
    opened.push(host);
    const boris = await join(code, 'Boris');
    await wait();

    host.start();

    expect(host.room().status).toBe('lobby');
    expect(boris.room().gameSlug).toBeNull();
  });

  it('tells every guest which game the host picked', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Boris');
    await wait();

    host.chooseGame({ difficulty: 'hard', gameSlug: 'pac-man', maxSeats: 3, minSeats: 2 });
    await wait();

    expect(boris.room().gameSlug).toBe('pac-man');
    expect(boris.room().difficulty).toBe('hard');
  });

  it('brings everybody back to the lobby after a match, without the players who left', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Boris');
    const cem = await join(code, 'Cem');
    host.start();
    await wait();
    cem.leave();
    await wait();

    host.returnToLobby();
    await wait();

    expect(boris.room().status).toBe('lobby');
    expect(host.room().seats.map((seat) => seat.name)).toEqual(['Ada', 'Boris']);
  });

  it('does not start with too few players', async () => {
    const code = freshCode();
    const host = await open(code);

    host.start();

    expect(host.room().status).toBe('lobby');
  });

  it('passes a score from one guest to the host and the other guest, with the real seat on it', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Bo');
    const cem = await join(code, 'Cem');
    const hostHeard: MatchMessage[] = [];
    const cemHeard: MatchMessage[] = [];
    host.onMessage((message) => hostHeard.push(message));
    cem.onMessage((message) => cemHeard.push(message));

    boris.send({ kind: 'score', score: 42 });
    await wait();

    expect(hostHeard).toContainEqual({ kind: 'score', score: 42, seatId: 'seat-2' });
    expect(cemHeard).toContainEqual({ kind: 'score', score: 42, seatId: 'seat-2' });
  });

  it('frees the seat of a guest who leaves the lobby', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Bo');
    await wait();

    boris.leave();
    await wait();

    expect(host.room().seats.map((seat) => seat.name)).toEqual(['Ada']);
  });

  it('keeps the seat of a guest who leaves during a match, marked as disconnected', async () => {
    const code = freshCode();
    const host = await open(code);
    const boris = await join(code, 'Bo');
    host.start();
    await wait();

    boris.leave();
    await wait();

    expect(host.room().seats.find((seat) => seat.id === 'seat-2')?.isConnected).toBe(false);
  });
});
