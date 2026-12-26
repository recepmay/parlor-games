// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { recallRoom } from '@/libraries/utilities/online/room-memory';

import { type RoomRequest, useRoomSession } from './use-room-session';

/** Every device that a test opened, so that none of them is still there in the next one. */
const devices: { unmount: () => void }[] = [];

const PATIENCE = { timeout: 5_000 };

async function meet() {
  const ada = openDevice({ gameSlug: 'nim', name: 'Ada', role: 'host' });
  const { room } = await ada.ready();
  const ben = openDevice({ code: room.code, name: 'Ben', role: 'guest' });
  await ben.ready();
  await waitFor(async () => expect((await ada.ready()).room.seats).toHaveLength(2), PATIENCE);

  return { ada, ben, code: room.code };
}

/** One device with the room page open. */
function openDevice(request?: RoomRequest) {
  const device = renderHook(() => useRoomSession());
  devices.push(device);
  if (request) act(() => device.result.current.open(request));

  /** The room as this device sees it. Waits until it has one. */
  const ready = () =>
    waitFor(() => {
      const { state } = device.result.current;
      if (state.phase !== 'ready') throw new Error(`The room is ${state.phase}`);

      return state;
    }, PATIENCE);

  return { ...device, now: () => device.result.current, ready };
}

beforeEach(() => {
  sessionStorage.clear();
  // Devices find each other inside this browser, see `choose-room-network.ts`.
  window.history.replaceState(null, '', '/room/?network=local');
});

afterEach(async () => {
  for (const device of devices.splice(0)) device.unmount();
  await new Promise((resolve) => setTimeout(resolve, 100));
  window.history.replaceState(null, '', '/');
});

describe('a room of friends', () => {
  it('starts with the game that was asked for', async () => {
    const ada = openDevice({ gameSlug: 'nim', name: 'Ada', role: 'host' });
    expect(ada.now().state.phase).toBe('connecting');
    expect(await ada.ready()).toMatchObject({ isHost: true, room: { gameSlug: 'nim' } });
  });

  it('plays a match: moves, scores, and back to the lobby', async () => {
    const { ada, ben } = await meet();
    act(() => ada.now().start());
    await waitFor(() => expect(ben.now().online).not.toBeNull(), PATIENCE);

    const heard = vi.fn();
    ben.now().online?.subscribe(heard);
    act(() => ada.now().online?.send({ take: 1 }, 1));
    await waitFor(() => expect(heard).toHaveBeenCalled(), PATIENCE);
    expect(heard).toHaveBeenCalledWith({ take: 1 }, expect.anything());

    act(() => ben.now().reportScore(12));
    await waitFor(
      async () => expect((await ada.ready()).scores).toEqual({ 'seat-2': 12 }),
      PATIENCE
    );

    act(() => ada.now().returnToLobby());
    await waitFor(async () => expect((await ben.ready()).match).toBeNull(), PATIENCE);
  });

  it('lets the host pick another game', async () => {
    const { ada, ben } = await meet();

    act(() =>
      ada.now().chooseGame({ difficulty: 'hard', gameSlug: 'reversi', maxSeats: 2, minSeats: 2 })
    );

    await waitFor(async () => expect((await ben.ready()).room.gameSlug).toBe('reversi'), PATIENCE);
  });

  it('carries what friends write, but no empty lines and not too many', async () => {
    const { ada, ben } = await meet();
    act(() => void ada.now().sendChat('  Good luck  '));
    await waitFor(
      () => expect(ben.now().chat.map(({ text }) => text)).toEqual(['Good luck']),
      PATIENCE
    );
    expect(ada.now().sendChat('   ')).toBe(false);

    let sentCount = 0;

    act(() => {
      while (sentCount < 100 && ada.now().sendChat(`Line ${sentCount}`)) sentCount += 1;
    });

    expect(sentCount).toBeLessThan(100);
  });

  it('keeps the room for a refresh, and forgets it when somebody leaves', async () => {
    const { ben, code } = await meet();
    expect(recallRoom()).toMatchObject({ role: expect.stringMatching(/guest|host/) as string });
    act(() => ben.now().leave());
    expect(ben.now().state.phase).toBe('idle');
    expect(recallRoom()).toBeNull();
    expect(code).toHaveLength(6);
  });

  it('tells the guests when the host closes the room', async () => {
    const { ada, ben } = await meet();
    act(() => ada.now().leave());
    await waitFor(
      () => expect(ben.now().state).toEqual({ cause: 'closed', phase: 'closed' }),
      PATIENCE
    );
  });

  it('explains why a room cannot be entered', async () => {
    const ben = openDevice({ code: 'ZZZZZZ', name: 'Ben', role: 'guest' });
    await waitFor(
      () => expect(ben.now().state).toEqual({ phase: 'failed', reason: 'not-found' }),
      PATIENCE
    );
  });
});

describe('two strangers', () => {
  it('start at once, and can only send reactions', async () => {
    const ada = openDevice({ gameSlug: 'nim', name: 'Ada', role: 'match' });
    await ada.ready();
    const ben = openDevice({ gameSlug: null, name: 'Ben', role: 'match' });
    await waitFor(async () => expect((await ben.ready()).match).not.toBeNull(), PATIENCE);
    await waitFor(async () => expect((await ada.ready()).match).not.toBeNull(), PATIENCE);

    expect(ada.now().sendChat('Where do you live?')).toBe(false);
    expect(ben.now().sendChat('Where do you live?')).toBe(false);
    act(() => void ada.now().sendChat('👍'));
    await waitFor(() => expect(ben.now().chat.map(({ text }) => text)).toEqual(['👍']), PATIENCE);
  });

  it('look for somebody else when the other one leaves', async () => {
    const ada = openDevice({ gameSlug: 'nim', name: 'Ada', role: 'match' });
    await ada.ready();
    const ben = openDevice({ gameSlug: 'nim', name: 'Ben', role: 'match' });
    await waitFor(async () => expect((await ada.ready()).match).not.toBeNull(), PATIENCE);
    await ben.ready();
    act(() => ben.now().leave());
    await waitFor(
      () => expect(ada.now().online === null || ada.now().state.phase === 'ready').toBe(true),
      PATIENCE
    );
  });
});
