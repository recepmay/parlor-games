import type { DataConnection, Peer } from 'peerjs';

import type { MatchMessage } from '@/types/room';

import { parseIceServers } from './ice-servers';
import {
  type GuestEndpoint,
  type GuestHandlers,
  type HostEndpoint,
  type HostHandlers,
  type RoomNetwork,
  RoomNetworkError,
} from './room-network';
import { parseMatchMessage } from './room-protocol';

/** Peer ids live in a namespace shared with every other site that uses the same free broker. */
const PEER_ID_PREFIX = 'bentolino-room-';
const CONNECT_TIMEOUT_MS = 12_000;

/** The broker says a code is free only after about five seconds, so a look takes that long at most. */
const LOOK_TIMEOUT_MS = 7000;

/** Once somebody is found, the others get this much longer to answer before the look ends. */
const LOOK_GRACE_MS = 500;

/** What was sent last, such as a goodbye, gets this long to go out before the connection is cut. */
const GOODBYE_MS = 250;

const peerIdFor = (code: string) => `${PEER_ID_PREFIX}${code}`;

/**
 * Closing on purpose lets the last message out first. When the page itself goes away there is no
 * time for that, and the other side has to hear at once that this device is gone.
 */
function closeSoon(destroy: () => void): () => void {
  window.addEventListener('pagehide', destroy, { once: true });

  return () => {
    window.removeEventListener('pagehide', destroy);
    setTimeout(destroy, GOODBYE_MS);
  };
}

/** Loads the peer library only when somebody actually opens a room, so no game pays for it. */
async function createPeer(peerId?: string): Promise<Peer> {
  const { Peer: PeerConstructor } = await import('peerjs');
  // Without a configured list the library's own default servers are used.
  const iceServers = parseIceServers(process.env.NEXT_PUBLIC_ICE_SERVERS);
  const options = iceServers ? { config: { iceServers } } : {};

  return peerId === undefined ? new PeerConstructor(options) : new PeerConstructor(peerId, options);
}

/**
 * Peer to peer over WebRTC. The free public PeerJS broker only introduces the two browsers to each
 * other; once they are connected the game's messages go directly between them.
 */
export const peerRoomNetwork: RoomNetwork = {
  async findOpen(codes) {
    const peer = await createPeer();
    const openCodes = new Set<string>();

    try {
      await new Promise<void>((resolve, reject) => {
        let freeCodeCount = 0;
        let timer = setTimeout(
          () => (peer.open ? resolve() : reject(new RoomNetworkError('unavailable'))),
          LOOK_TIMEOUT_MS
        );
        peer.on('error', (error) => {
          if (error.type !== 'peer-unavailable') {
            reject(new RoomNetworkError('unavailable'));

            return;
          }

          freeCodeCount += 1;
          if (freeCodeCount + openCodes.size === codes.length) resolve();
        });
        peer.once('open', () => {
          for (const code of codes) {
            const link = peer.connect(peerIdFor(code), { reliable: true });
            link.once('open', () => {
              openCodes.add(code);
              clearTimeout(timer);
              timer = setTimeout(resolve, LOOK_GRACE_MS);
            });
          }
        });
      });
    } finally {
      peer.destroy();
    }

    return codes.filter((code) => openCodes.has(code));
  },

  async host(code, handlers: HostHandlers): Promise<HostEndpoint> {
    const connections = new Map<string, DataConnection>();

    const listenOn = (listeningPeer: Peer) => {
      listeningPeer.on('connection', (connection) => {
        const guestId = connection.peer;
        connection.on('open', () => {
          connections.set(guestId, connection);
          handlers.onGuestJoined(guestId);
        });
        connection.on('data', (data) => {
          const message = parseMatchMessage(data);
          if (message) handlers.onMessage(guestId, message);
        });
        connection.on('close', () => {
          if (connections.delete(guestId)) handlers.onGuestLeft(guestId);
        });
      });
    };

    let isClosed = false;
    const peers = [await createPeer(peerIdFor(code))] as [Peer, ...Peer[]];
    const [peer] = peers;

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new RoomNetworkError('unavailable')),
        CONNECT_TIMEOUT_MS
      );

      peer.once('open', () => {
        clearTimeout(timer);
        resolve();
      });
      peer.once('error', (error) => {
        clearTimeout(timer);
        reject(
          new RoomNetworkError(error.type === 'unavailable-id' ? 'code-taken' : 'unavailable')
        );
      });
    }).catch((error: unknown) => {
      peer.destroy();
      throw error;
    });

    listenOn(peer);

    return {
      close: closeSoon(() => {
        isClosed = true;
        for (const openPeer of peers) openPeer.destroy();
      }),
      moveTo: (nextCode) => {
        // Leaves the broker, which frees the code, and keeps the direct links that are already open.
        peer.disconnect();
        // If the new code cannot be opened the match goes on, only nobody can come back to it.
        void createPeer(peerIdFor(nextCode)).then((nextPeer) => {
          if (isClosed) {
            nextPeer.destroy();

            return;
          }

          peers.push(nextPeer);
          listenOn(nextPeer);
        });
      },
      sendTo: (guestId, message) => connections.get(guestId)?.send(message),
    };
  },

  async join(code, handlers: GuestHandlers): Promise<GuestEndpoint> {
    const peer = await createPeer();

    const connection = await new Promise<DataConnection>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new RoomNetworkError('unavailable')),
        CONNECT_TIMEOUT_MS
      );

      peer.once('error', (error) => {
        clearTimeout(timer);
        reject(
          new RoomNetworkError(error.type === 'peer-unavailable' ? 'not-found' : 'unavailable')
        );
      });
      peer.once('open', () => {
        const link = peer.connect(peerIdFor(code), { reliable: true });
        link.once('open', () => {
          clearTimeout(timer);
          resolve(link);
        });
      });
    }).catch((error: unknown) => {
      peer.destroy();
      throw error;
    });

    connection.on('data', (data) => {
      const message: MatchMessage | null = parseMatchMessage(data);
      if (message) handlers.onMessage(message);
    });
    connection.on('close', handlers.onClosed);

    return {
      close: closeSoon(() => peer.destroy()),
      send: (message) => connection.send(message),
    };
  },
};
