import type { Room, RoomSeat } from '@/types/room';

import { SEAT_TONES } from '@/libraries/utilities/game/roster';

/** The host has the first seat, and keeps it as long as the room exists. */
export const HOST_SEAT_ID = 'seat-1';

/** The seat at a place in the room, counted from zero. */
export function toSeat(position: number, name: string, picture?: string): RoomSeat {
  return {
    id: `seat-${position + 1}`,
    isConnected: true,
    kind: 'human',
    name,
    ...(picture && { picture }),
    tone: SEAT_TONES[position] ?? 'mint',
  };
}

/** The place of a seat in the room, counted from zero. */
export const seatPosition = (seatId: string) => Number(seatId.replace('seat-', '')) - 1;

/** Whether somebody is here right now, and not gone or on their way back. */
export const isPresent = (seat: RoomSeat): boolean => seat.isConnected && !seat.isAway;

/**
 * Who plays the next match, and who watches because the game has no place for them. The host always
 * plays. From the lobby whoever watched the last match goes first, so that everybody gets a turn. A
 * rematch is between the same people, and a watcher only takes a place that is free.
 */
export function lineUp({ maxSeats, seats, status }: Pick<Room, 'maxSeats' | 'seats' | 'status'>) {
  const priority = (seat: RoomSeat) =>
    seat.id === HOST_SEAT_ID ? 0 : (seat.isWatching === true) === (status === 'lobby') ? 1 : 2;

  const byPosition = (first: RoomSeat, second: RoomSeat) =>
    seatPosition(first.id) - seatPosition(second.id);

  const queue = seats.filter(isPresent).sort((first, second) => priority(first) - priority(second));

  return {
    players: queue.slice(0, maxSeats).sort(byPosition),
    watchers: queue.slice(maxSeats).sort(byPosition),
  };
}

/** Two people can type the same name, so a later one gets a number to tell them apart. */
export function uniqueName(name: string, seats: readonly RoomSeat[]): string {
  const takenNames = new Set(seats.map((seat) => seat.name));
  let candidate = name;
  for (let number = 2; takenNames.has(candidate); number += 1) candidate = `${name} ${number}`;

  return candidate;
}
