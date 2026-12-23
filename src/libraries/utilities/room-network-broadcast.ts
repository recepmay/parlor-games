import type { MatchMessage } from '@/types/room';

import {
  type GuestEndpoint,
  type GuestHandlers,
  type HostEndpoint,
  type HostHandlers,
  type RoomNetwork,
  RoomNetworkError,
} from './room-network';
import { parseMatchMessage } from './room-protocol';

const CHANNEL_PREFIX = 'parlor-games-room-';
/** How long to wait for an answer from another tab. Tabs of one browser answer almost at once. */
const ANSWER_TIMEOUT_MS = 600;

type Envelope =
  | { from: string; kind: 'bye' }
  | { from: string; kind: 'closed' }
  | { from: string; kind: 'data'; payload: unknown; to: string }
  | { from: string; kind: 'hello' }
  | { from: string; kind: 'probe' }
  | { from: string; kind: 'taken'; to: string }
  | { from: string; kind: 'welcome'; to: string };

/** Closing the tab is leaving the room, even though nobody pressed the button. */
function closeWhenPageCloses(close: () => void): () => void {
  if (typeof window === 'undefined') return close;
  window.addEventListener('pagehide', close);
  return () => {
    window.removeEventListener('pagehide', close);
    close();
  };
}

const createId = () => `tab-${Math.random().toString(36).slice(2, 10)}`;

/**
 * Rooms between tabs of the same browser. It needs no internet, so it is how rooms are tried out
 * and tested, and it is the fallback for a person on their own computer with two windows open.
 */
export const broadcastRoomNetwork: RoomNetwork = {
  async host(code, handlers: HostHandlers): Promise<HostEndpoint> {
    const channel = new BroadcastChannel(`${CHANNEL_PREFIX}${code}`);
    const hostId = createId();
    const guests = new Set<string>();
    let isClosed = false;

    const isTaken = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => finish(false), ANSWER_TIMEOUT_MS);
      const listener = (event: MessageEvent<Envelope>) => {
        const envelope = event.data;
        if (envelope.kind === 'taken' && envelope.to === hostId) return finish(true);
        if (envelope.kind !== 'probe') return;
        // Two tabs trying for the same code at once: the lower id keeps it, the other gives way.
        if (envelope.from < hostId) return finish(true);
        channel.postMessage({ from: hostId, kind: 'taken', to: envelope.from } satisfies Envelope);
      };
      const finish = (result: boolean) => {
        clearTimeout(timer);
        channel.removeEventListener('message', listener);
        resolve(result);
      };
      channel.addEventListener('message', listener);
      channel.postMessage({ from: hostId, kind: 'probe' } satisfies Envelope);
    });
    if (isTaken) {
      channel.close();
      throw new RoomNetworkError('code-taken');
    }

    channel.addEventListener('message', (event: MessageEvent<Envelope>) => {
      const envelope = event.data;
      if (envelope.kind === 'probe') {
        channel.postMessage({ from: hostId, kind: 'taken', to: envelope.from } satisfies Envelope);
      } else if (envelope.kind === 'hello') {
        guests.add(envelope.from);
        channel.postMessage({
          from: hostId,
          kind: 'welcome',
          to: envelope.from,
        } satisfies Envelope);
        handlers.onGuestJoined(envelope.from);
      } else if (envelope.kind === 'bye') {
        if (guests.delete(envelope.from)) handlers.onGuestLeft(envelope.from);
      } else if (envelope.kind === 'data' && envelope.to === hostId) {
        const message = parseMatchMessage(envelope.payload);
        if (message) handlers.onMessage(envelope.from, message);
      }
    });

    const close = () => {
      if (isClosed) return;
      isClosed = true;
      channel.postMessage({ from: hostId, kind: 'closed' } satisfies Envelope);
      channel.close();
    };
    return {
      close: closeWhenPageCloses(close),
      sendTo: (guestId, message) =>
        channel.postMessage({
          from: hostId,
          kind: 'data',
          payload: message,
          to: guestId,
        } satisfies Envelope),
    };
  },

  async join(code, handlers: GuestHandlers): Promise<GuestEndpoint> {
    const channel = new BroadcastChannel(`${CHANNEL_PREFIX}${code}`);
    const guestId = createId();
    let hostId: null | string = null;
    let isClosed = false;

    channel.addEventListener('message', (event: MessageEvent<Envelope>) => {
      const envelope = event.data;
      if (envelope.kind === 'closed' && envelope.from === hostId) {
        handlers.onClosed();
      } else if (envelope.kind === 'data' && envelope.to === guestId) {
        const message = parseMatchMessage(envelope.payload);
        if (message) handlers.onMessage(message);
      }
    });

    hostId = await new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        channel.close();
        reject(new RoomNetworkError('not-found'));
      }, ANSWER_TIMEOUT_MS);
      const listener = (event: MessageEvent<Envelope>) => {
        if (event.data.kind !== 'welcome' || event.data.to !== guestId) return;
        clearTimeout(timer);
        channel.removeEventListener('message', listener);
        resolve(event.data.from);
      };
      channel.addEventListener('message', listener);
      channel.postMessage({ from: guestId, kind: 'hello' } satisfies Envelope);
    });
    const hostIdentity = hostId;

    const close = () => {
      if (isClosed) return;
      isClosed = true;
      channel.postMessage({ from: guestId, kind: 'bye' } satisfies Envelope);
      channel.close();
    };
    return {
      close: closeWhenPageCloses(close),
      send: (message: MatchMessage) =>
        channel.postMessage({
          from: guestId,
          kind: 'data',
          payload: message,
          to: hostIdentity,
        } satisfies Envelope),
    };
  },
};
