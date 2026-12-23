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
const PEER_ID_PREFIX = 'parlor-games-room-';
const CONNECT_TIMEOUT_MS = 12_000;

const peerIdFor = (code: string) => `${PEER_ID_PREFIX}${code}`;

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
  async host(code, handlers: HostHandlers): Promise<HostEndpoint> {
    const peer = await createPeer(peerIdFor(code));
    const connections = new Map<string, DataConnection>();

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

    peer.on('connection', (connection) => {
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

    return {
      close: () => peer.destroy(),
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
      close: () => peer.destroy(),
      send: (message) => connection.send(message),
    };
  },
};
