import type { RoomMemory } from './room-memory';
import type { RoomSession } from './room-session';

import { hostRoom, type HostSnapshot } from './host-room';
import { joinRoom } from './join-room';
import { type RoomNetwork, RoomNetworkError, type RoomNetworkErrorReason } from './room-network';

/** As long as the host keeps the seat of somebody who vanished. */
const PATIENCE_MILLISECONDS = 30_000;
const RETRY_MILLISECONDS = 1500;

/**
 * Answers that can change by themselves. The host may be coming back as well, and after a refresh
 * the old page can hold the room's code for a moment longer.
 */
const PASSING_REASONS: readonly RoomNetworkErrorReason[] = [
  'code-taken',
  'not-found',
  'unavailable',
];

export interface ReturnOptions {
  /** Asked before every new try, so that nobody is brought back to a room they have left. */
  isCancelled: () => boolean;
  memory: RoomMemory;
  network: RoomNetwork;
  onSnapshot?: (snapshot: HostSnapshot) => void;
  /** How long to keep trying, and the pause between two tries. Only tests need other times. */
  patienceMilliseconds?: number;
  retryMilliseconds?: number;
}

/** Brings this device back to the room it was in, as the host or on its old seat. */
export async function returnToRoom(options: ReturnOptions): Promise<RoomSession> {
  const { isCancelled, memory, network, onSnapshot } = options;
  const { patienceMilliseconds = PATIENCE_MILLISECONDS } = options;
  const { retryMilliseconds = RETRY_MILLISECONDS } = options;
  const giveUpAt = Date.now() + patienceMilliseconds;

  for (;;) {
    try {
      if (memory.role === 'guest') {
        const { code, name, token } = memory;

        return await joinRoom({ code, name, network, token });
      }

      const { room } = memory.snapshot;

      return await hostRoom({
        capacity: room.capacity,
        code: room.code,
        name: memory.name,
        network,
        onSnapshot,
        resume: memory.snapshot,
      });
    } catch (error) {
      const canChange = error instanceof RoomNetworkError && PASSING_REASONS.includes(error.reason);
      if (!canChange || isCancelled() || Date.now() + retryMilliseconds > giveUpAt) throw error;
      await new Promise((resolve) => setTimeout(resolve, retryMilliseconds));
    }
  }
}
