// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import type { MatchMessage } from '@/types/room';

import { peerRoomNetwork } from './room-network-peer';

type Listener = (value?: unknown) => void;

const { broker, FakePeer } = vi.hoisted(() => {
  /** What `Peer` and `DataConnection` have in common: things that happen, and who listens. */
  class Emitter {
    private readonly listeners = new Map<string, Listener[]>();

    emit(event: string, value?: unknown) {
      for (const listener of this.listeners.get(event) ?? []) listener(value);
    }

    // eslint-disable-next-line id-length -- the name that PeerJS gives it
    on(event: string, listener: Listener) {
      this.listeners.set(event, [...(this.listeners.get(event) ?? []), listener]);
    }

    once(event: string, listener: Listener) {
      this.on(event, listener);
    }
  }

  class FakeConnection extends Emitter {
    other?: FakeConnection;

    constructor(readonly peer: string) {
      super();
    }

    close() {
      this.emit('close');
      this.other?.emit('close');
    }

    send(data: unknown) {
      this.other?.emit('data', data);
    }
  }

  /** Every open peer by its id, the way the real broker knows them. */
  const peers = new Map<string, FakePeerOfTest>();
  const state = { guestCount: 0, isOnline: true, peers };

  class FakePeerOfTest extends Emitter {
    readonly connections: FakeConnection[] = [];
    readonly id: string;
    open = false;
    private isDestroyed = false;

    constructor(first?: object | string) {
      super();
      this.id = typeof first === 'string' ? first : `guest-${(state.guestCount += 1)}`;

      setTimeout(() => {
        if (!state.isOnline || this.isDestroyed) return;
        if (peers.has(this.id)) return this.emit('error', { type: 'unavailable-id' });
        peers.set(this.id, this);
        this.open = true;
        this.emit('open');
      }, 1);
    }

    connect(id: string) {
      const here = new FakeConnection(id);

      setTimeout(() => {
        const target = peers.get(id);
        if (!target) return this.emit('error', { type: 'peer-unavailable' });
        const there = new FakeConnection(this.id);
        here.other = there;
        there.other = here;
        this.connections.push(here);
        target.connections.push(there);
        target.emit('connection', there);
        there.emit('open');
        here.emit('open');
      }, 1);

      return here;
    }

    destroy() {
      this.isDestroyed = true;
      peers.delete(this.id);
      for (const connection of this.connections.splice(0)) connection.close();
    }

    disconnect() {
      peers.delete(this.id);
    }
  }

  return { broker: state, FakePeer: FakePeerOfTest };
});

vi.mock('peerjs', () => ({ Peer: FakePeer }));

const HELLO: MatchMessage = { kind: 'chat', seatId: 'seat-1', text: 'Hello' };

const hostHandlers = () => ({ onGuestJoined: vi.fn(), onGuestLeft: vi.fn(), onMessage: vi.fn() });
const guestHandlers = () => ({ onClosed: vi.fn(), onMessage: vi.fn() });

// Loaded once in real time, because loading does not listen to a clock that stands still.
beforeAll(async () => {
  await import('peerjs');
});

beforeEach(() => {
  vi.useFakeTimers();
  broker.peers.clear();
  broker.isOnline = true;
});

afterEach(() => vi.useRealTimers());

async function meet() {
  const host = hostHandlers();
  const guest = guestHandlers();
  const room = await settle(peerRoomNetwork.host('AAAAAA', host), 50);
  const seat = await settle(peerRoomNetwork.join('AAAAAA', guest), 50);

  return { guest, host, room, seat };
}

/** Lets the clock run while a promise is waited for. */
async function settle<Value>(promise: Promise<Value>, milliseconds = 20_000): Promise<Value> {
  promise.catch(() => undefined);
  await vi.advanceTimersByTimeAsync(milliseconds);

  return promise;
}

describe('the link between two devices', () => {
  it('carries messages both ways', async () => {
    const { guest, host, room, seat } = await meet();
    const [guestId] = host.onGuestJoined.mock.calls[0] as [string];

    seat.send(HELLO);
    expect(host.onMessage).toHaveBeenCalledWith(guestId, HELLO);

    room.sendTo(guestId, HELLO);
    expect(guest.onMessage).toHaveBeenCalledWith(HELLO);
  });

  it('ignores anything that is not a message of the site', async () => {
    const { host, seat } = await meet();
    seat.send({ kind: 'nonsense' } as unknown as MatchMessage);
    expect(host.onMessage).not.toHaveBeenCalled();
  });

  it('tells the other side when somebody goes', async () => {
    const { host, seat } = await meet();
    seat.close();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(host.onGuestLeft).toHaveBeenCalledTimes(1);
  });

  it('tells the guests when the host goes', async () => {
    const { guest, room } = await meet();
    room.close();
    await vi.advanceTimersByTimeAsync(1_000);
    expect(guest.onClosed).toHaveBeenCalled();
  });

  it('cuts the connection at once when the page is closed', async () => {
    const { host } = await meet();
    window.dispatchEvent(new Event('pagehide'));
    expect(host.onGuestLeft).toHaveBeenCalled();
  });

  it('moves to another code and keeps whoever is there', async () => {
    const { guest, host, room } = await meet();
    room.moveTo('BBBBBB');
    await vi.advanceTimersByTimeAsync(50);

    expect(await settle(peerRoomNetwork.findOpen(['AAAAAA', 'BBBBBB']))).toEqual(['BBBBBB']);
    room.sendTo((host.onGuestJoined.mock.calls[0] as [string])[0], HELLO);
    expect(guest.onMessage).toHaveBeenCalledWith(HELLO);
  });

  it('does not open a new code after the room was closed', async () => {
    const { room } = await meet();
    room.moveTo('BBBBBB');
    window.dispatchEvent(new Event('pagehide'));
    await vi.advanceTimersByTimeAsync(1_000);
    expect([...broker.peers.keys()].filter((id) => id.endsWith('BBBBBB'))).toEqual([]);
  });
});

describe('what can go wrong', () => {
  it('refuses a code that is in use', async () => {
    await meet();
    const second = peerRoomNetwork.host('AAAAAA', hostHandlers());
    await expect(settle(second)).rejects.toMatchObject({ reason: 'code-taken' });
  });

  it('says so when nobody has a room with this code', async () => {
    const guest = peerRoomNetwork.join('ZZZZZZ', guestHandlers());
    await expect(settle(guest)).rejects.toMatchObject({ reason: 'not-found' });
  });

  it('gives up without a connection', async () => {
    broker.isOnline = false;

    await expect(settle(peerRoomNetwork.host('AAAAAA', hostHandlers()))).rejects.toMatchObject({
      reason: 'unavailable',
    });

    await expect(settle(peerRoomNetwork.join('AAAAAA', guestHandlers()))).rejects.toMatchObject({
      reason: 'unavailable',
    });

    await expect(settle(peerRoomNetwork.findOpen(['AAAAAA']))).rejects.toMatchObject({
      reason: 'unavailable',
    });
  });

  it('finds no rooms when there are none', async () => {
    expect(await settle(peerRoomNetwork.findOpen(['AAAAAA', 'BBBBBB']))).toEqual([]);
  });
});
