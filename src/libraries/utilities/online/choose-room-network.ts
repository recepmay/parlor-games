import type { RoomNetwork } from './room-network';

import { broadcastRoomNetwork } from './room-network-broadcast';
import { peerRoomNetwork } from './room-network-peer';

/**
 * `?network=local` keeps a connection inside one browser, between tabs. It needs no internet, which
 * is how rooms are tried out. Everybody else uses the peer-to-peer link.
 */
export function chooseRoomNetwork(search: string): RoomNetwork {
  return new URLSearchParams(search).get('network') === 'local'
    ? broadcastRoomNetwork
    : peerRoomNetwork;
}
