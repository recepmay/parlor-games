import type { RoomCode } from '@/types/room';

import { createRoomCode } from './room-code';
import { type GuestEndpoint, type RoomNetwork, RoomNetworkError } from './room-network';

/** How long to wait for the results once the two devices are connected. */
const ANSWER_TIMEOUT_MILLISECONDS = 15_000;

export interface ResultsOffer {
  code: RoomCode;
  stop: () => void;
}

export interface ResultsOfferOptions {
  network: RoomNetwork;
  /** Called once the other device has everything. The code stops working then. */
  onReceived: () => void;
  text: string;
}

/**
 * Sends the results of this device straight to another one, which only needs the code. They are not
 * kept anywhere in between. Rejects with a `RoomNetworkError`.
 */
export async function offerResults(options: ResultsOfferOptions): Promise<ResultsOffer> {
  const { network, onReceived, text } = options;
  const code = createRoomCode();
  // The first device that asks is the only one that gets an answer.
  let receiverId: null | string = null;

  const endpoint = await network.host(code, {
    onGuestJoined: () => undefined,
    onGuestLeft: (guestId) => {
      if (guestId === receiverId) receiverId = null;
    },
    onMessage: (guestId, message) => {
      if (message.kind === 'results-asked') {
        receiverId ??= guestId;
        if (guestId === receiverId) endpoint.sendTo(guestId, { kind: 'results', text });
      } else if (message.kind === 'results-received' && guestId === receiverId) {
        endpoint.close();
        onReceived();
      }
    },
  });

  return { code, stop: endpoint.close };
}

/** Gets the results from the device that shows this code. Rejects with a `RoomNetworkError`. */
export async function receiveResults(code: RoomCode, network: RoomNetwork): Promise<string> {
  const connection: { endpoint?: GuestEndpoint } = {};
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await new Promise<string>((resolve, reject) => {
      network
        .join(code, {
          onClosed: () => reject(new RoomNetworkError('unavailable')),
          onMessage: (message) => {
            if (message.kind !== 'results') return;
            connection.endpoint?.send({ kind: 'results-received' });
            resolve(message.text);
          },
        })
        .then((endpoint) => {
          connection.endpoint = endpoint;
          // A code that belongs to a room never answers this question.
          timer = setTimeout(
            () => reject(new RoomNetworkError('not-found')),
            ANSWER_TIMEOUT_MILLISECONDS
          );
          endpoint.send({ kind: 'results-asked' });
        })
        .catch(reject);
    });
  } finally {
    clearTimeout(timer);
    connection.endpoint?.close();
  }
}
