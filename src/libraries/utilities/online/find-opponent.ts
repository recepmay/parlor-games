import type { RoomSession } from './room-session';

import { hostRoom, type HostSnapshot } from './host-room';
import { joinRoom } from './join-room';
import { agreeOnGame, QUEUE_PLACES, queueCodeFor } from './matchmaking';
import { type RoomNetwork, RoomNetworkError } from './room-network';

const OPPONENT_ROOM_CAPACITY = 2;

/** Places are looked at this many at a time. The front of the row fills first, so one look usually does. */
const PLACES_PER_LOOK = 8;

/** A place that was just taken is still opening, so joining it is tried a few times. */
const JOIN_RETRIES_AFTER_RACE = 4;
const JOIN_RETRY_DELAY_MILLISECONDS = 350;

const waitFor = (delayMilliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, delayMilliseconds));

export interface FindOpponentOptions {
  name: string;
  network: RoomNetwork;
  /** See `HostOptions.onSnapshot`. Only used when this device ends up as the host. */
  onSnapshot?: (snapshot: HostSnapshot) => void;
  picture?: string;
  /** The game this person wants to play, or null for any game. */
  wantedGame: null | string;
}

/**
 * Looks for somebody who is already waiting and joins them. If nobody fits, waits in the first free
 * place so the next person to look finds you. Resolves with the room either way: as a guest in the
 * waiting room found, or as the host of a new one.
 */
export async function findOpponent(options: FindOpponentOptions): Promise<RoomSession> {
  // People who were asked and did not fit: they want another game, or were just paired.
  const triedPlaces = new Set<number>();

  // The whole row is looked at before sitting down, because somebody can be waiting beyond a free
  // place that was given up a moment ago. A stretch with nobody in it is taken as the end.
  for (let first = 0; first < QUEUE_PLACES; first += PLACES_PER_LOOK) {
    const places = Array.from({ length: PLACES_PER_LOOK }, (_, index) => first + index);
    const openCodes = await options.network.findOpen(places.map(queueCodeFor));
    const takenPlaces = places.filter((place) => openCodes.includes(queueCodeFor(place)));

    for (const place of takenPlaces) {
      triedPlaces.add(place);
      const answer = await tryToJoin(queueCodeFor(place), options);
      if (typeof answer === 'object') return answer;
    }

    if (takenPlaces.length === 0) break;
  }

  for (let place = 0; place < QUEUE_PLACES; place += 1) {
    if (triedPlaces.has(place)) continue;
    const code = queueCodeFor(place);
    const hosted = await tryToHost(code, options);
    if (hosted) return hosted;

    // Somebody took this place a moment ago, so they are waiting there, once they finish opening it.
    for (let retry = 0; retry < JOIN_RETRIES_AFTER_RACE; retry += 1) {
      const answer = await tryToJoin(code, options);
      if (typeof answer === 'object') return answer;
      if (answer === 'does-not-fit') break;
      await waitFor(JOIN_RETRY_DELAY_MILLISECONDS);
    }
  }

  throw new RoomNetworkError('unavailable');
}

async function tryToHost(code: string, options: FindOpponentOptions): Promise<null | RoomSession> {
  try {
    return await hostRoom({
      admit: (guestWish) => agreeOnGame(options.wantedGame, guestWish),
      capacity: OPPONENT_ROOM_CAPACITY,
      code,
      name: options.name,
      network: options.network,
      onSnapshot: options.onSnapshot,
      picture: options.picture,
    });
  } catch (error) {
    if (error instanceof RoomNetworkError && error.reason === 'code-taken') return null;
    throw error;
  }
}

async function tryToJoin(
  code: string,
  options: FindOpponentOptions
): Promise<'does-not-fit' | 'nobody-there' | RoomSession> {
  try {
    return await joinRoom({
      code,
      name: options.name,
      network: options.network,
      picture: options.picture,
      wantedGame: options.wantedGame,
    });
  } catch (error) {
    if (!(error instanceof RoomNetworkError)) throw error;

    return error.reason === 'not-found' ? 'nobody-there' : 'does-not-fit';
  }
}
