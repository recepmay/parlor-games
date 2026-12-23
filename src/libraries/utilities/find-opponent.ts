import type { RoomNetwork } from './room-network';

import { QUEUE_SLOTS, queueCodeFor } from './matchmaking';
import { RoomNetworkError } from './room-network';
import { hostRoom, joinRoom, type RoomSession } from './room-session';

const OPPONENT_ROOM_CAPACITY = 2;

/** A place that was just taken is still opening, so joining it is tried a few times. */
const JOIN_RETRIES_AFTER_RACE = 4;
const JOIN_RETRY_DELAY_MILLISECONDS = 350;

const waitFor = (delayMilliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, delayMilliseconds));

export interface FindOpponentOptions {
  /** What both people want: a game's name, or `any`. See `bucketFor`. */
  bucket: string;
  name: string;
  network: RoomNetwork;
}

const isNetworkError = (error: unknown): error is RoomNetworkError =>
  error instanceof RoomNetworkError;

/**
 * Looks for somebody who is already waiting and joins them. If nobody is, waits in the first free
 * place so the next person to look finds you. Resolves with the room either way: as a guest in the
 * waiting room found, or as the host of a new one.
 */
export async function findOpponent(options: FindOpponentOptions): Promise<RoomSession> {
  for (let slot = 0; slot < QUEUE_SLOTS; slot += 1) {
    const code = queueCodeFor(options.bucket, slot);
    const joined = await tryToJoin(code, options);
    if (joined) return joined;
    const hosted = await tryToHost(code, options);
    if (hosted) return hosted;
    // Somebody took this place a moment ago, so they are waiting there, once they finish opening it.
    for (let retry = 0; retry < JOIN_RETRIES_AFTER_RACE; retry += 1) {
      await waitFor(JOIN_RETRY_DELAY_MILLISECONDS);
      const joinedAfterRace = await tryToJoin(code, options);
      if (joinedAfterRace) return joinedAfterRace;
    }
  }
  throw new RoomNetworkError('unavailable');
}

async function tryToHost(code: string, options: FindOpponentOptions): Promise<null | RoomSession> {
  try {
    return await hostRoom({
      capacity: OPPONENT_ROOM_CAPACITY,
      code,
      name: options.name,
      network: options.network,
    });
  } catch (error) {
    if (isNetworkError(error) && error.reason === 'code-taken') return null;
    throw error;
  }
}

async function tryToJoin(code: string, options: FindOpponentOptions): Promise<null | RoomSession> {
  try {
    return await joinRoom({ code, name: options.name, network: options.network });
  } catch (error) {
    if (isNetworkError(error)) return null;
    throw error;
  }
}
