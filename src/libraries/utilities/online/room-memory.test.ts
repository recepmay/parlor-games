// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import type { HostSnapshot } from './host-room';

import {
  countResultOnce,
  forgetRoom,
  readPrivateNote,
  recallRoom,
  rememberRoom,
  writePrivateNote,
} from './room-memory';

const SNAPSHOT: HostSnapshot = {
  history: [{ kind: 'chat', seatId: 'seat-1', text: 'hello' }],
  room: {
    capacity: 2,
    code: 'K7MQ2X',
    difficulty: 'medium',
    gameSlug: 'four-in-a-row',
    hostSeatId: 'seat-1',
    matchId: 1,
    maxSeats: 2,
    minSeats: 2,
    seats: [{ id: 'seat-1', isConnected: true, kind: 'human', name: 'Ada', tone: 'you' }],
    status: 'playing',
  },
  tokens: { 'seat-2': 'secret' },
};

const NOW = 1_000_000_000;
const HOUR_MILLISECONDS = 60 * 60 * 1000;

beforeEach(() => sessionStorage.clear());

describe('the room this tab was in', () => {
  it('is empty at first, and after it is forgotten', () => {
    expect(recallRoom(NOW)).toBeNull();
    rememberRoom({ code: 'K7MQ2X', name: 'Bo', role: 'guest', token: 'secret' }, NOW);
    forgetRoom();
    expect(recallRoom(NOW)).toBeNull();
  });

  it('gives back what a guest and a host need to return', () => {
    const guest = { code: 'K7MQ2X', name: 'Bo', role: 'guest', token: 'secret' } as const;
    rememberRoom(guest, NOW);
    expect(recallRoom(NOW + 1000)).toEqual(guest);

    const host = { name: 'Ada', role: 'host', snapshot: SNAPSHOT } as const;
    rememberRoom(host, NOW);
    expect(recallRoom(NOW + 1000)).toEqual(host);
  });

  it('is too old after an hour', () => {
    rememberRoom({ code: 'K7MQ2X', name: 'Bo', role: 'guest', token: 'secret' }, NOW);
    expect(recallRoom(NOW + HOUR_MILLISECONDS + 1)).toBeNull();
  });

  it('ignores anything it cannot read', () => {
    for (const text of ['{', '[]', '{"role":"guest","savedAt":1000000000}', '{"role":"king"}']) {
      sessionStorage.setItem('bentolino:room', text);
      expect(recallRoom(NOW)).toBeNull();
    }
  });
});

describe('the result of an online match', () => {
  it('counts once, also when the match is played back after a refresh', () => {
    expect(countResultOnce('K7MQ2X:1')).toBe(true);
    expect(countResultOnce('K7MQ2X:1')).toBe(false);
    expect(countResultOnce('K7MQ2X:2')).toBe(true);
  });
});

describe('a private note', () => {
  it('belongs to one match of one room', () => {
    writePrivateNote('K7MQ2X:1', [1, 2]);

    expect(readPrivateNote('K7MQ2X:1')).toEqual([1, 2]);
    expect(readPrivateNote('K7MQ2X:2')).toBeNull();
  });
});
