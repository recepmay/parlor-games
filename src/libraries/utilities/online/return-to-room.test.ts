// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import type { RoomMemory } from './room-memory';
import type { RoomSession } from './room-session';

import { hostRoom, type HostSnapshot } from './host-room';
import { joinRoom } from './join-room';
import { returnToRoom } from './return-to-room';
import { broadcastRoomNetwork } from './room-network-broadcast';

const opened: RoomSession[] = [];
const QUICK = { patienceMilliseconds: 1500, retryMilliseconds: 50 };
const wait = (milliseconds = 30) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const keep = (session: RoomSession) => {
  opened.push(session);

  return session;
};

const comeBack = (memory: RoomMemory, isCancelled = () => false) =>
  returnToRoom({ ...QUICK, isCancelled, memory, network: broadcastRoomNetwork }).then(keep);

afterEach(() => {
  for (const session of opened.splice(0)) session.leave();
});

async function playInRoom(code: string) {
  const saved: { snapshot?: HostSnapshot } = {};

  const host = keep(
    await hostRoom({
      capacity: 2,
      code,
      name: 'Ada',
      network: broadcastRoomNetwork,
      onSnapshot: (snapshot) => {
        saved.snapshot = snapshot;
      },
    })
  );

  host.chooseGame({ difficulty: 'medium', gameSlug: 'nim', maxSeats: 2, minSeats: 2 });
  const guest = keep(await joinRoom({ code, name: 'Bo', network: broadcastRoomNetwork }));
  host.start();
  await wait();
  const guestMemory: RoomMemory = { code, name: 'Bo', role: 'guest', token: guest.token };

  return { guest, guestMemory, host, saved };
}

describe('returnToRoom', () => {
  it('waits for a host who is on the way back too', async () => {
    const { guestMemory, host, saved } = await playInRoom('RETAAA');
    const snapshot = saved.snapshot as HostSnapshot;
    host.leave();
    await wait();

    const guestReturn = comeBack(guestMemory);
    await wait(200);
    const hostAgain = await comeBack({ name: 'Ada', role: 'host', snapshot });
    const guestAgain = await guestReturn;

    expect(hostAgain.isHost).toBe(true);
    expect(guestAgain.localSeatId).toBe('seat-2');
    expect(guestAgain.room().status).toBe('playing');
  });

  it('gives up when the room does not come back', async () => {
    await expect(
      comeBack({ code: 'RETBBB', name: 'Bo', role: 'guest', token: 'secret' })
    ).rejects.toMatchObject({ reason: 'not-found' });
  });

  it('gives up at once when the room is full without this person', async () => {
    const { guestMemory } = await playInRoom('RETCCC');
    const startedAt = Date.now();

    await expect(comeBack({ ...guestMemory, token: 'old' } as RoomMemory)).rejects.toMatchObject({
      reason: 'room-full',
    });
    expect(Date.now() - startedAt).toBeLessThan(QUICK.patienceMilliseconds);
  });

  it('stops trying when the person has gone elsewhere', async () => {
    const startedAt = Date.now();

    await expect(
      comeBack({ code: 'RETDDD', name: 'Bo', role: 'guest', token: 'secret' }, () => true)
    ).rejects.toMatchObject({ reason: 'not-found' });
    expect(Date.now() - startedAt).toBeLessThan(QUICK.patienceMilliseconds);
  });
});
