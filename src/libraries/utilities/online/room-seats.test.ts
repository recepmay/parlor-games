import { describe, expect, it } from 'vitest';

import type { RoomSeat } from '@/types/room';

import { lineUp, seatPosition, toSeat, uniqueName } from './room-seats';

const seats = (...names: string[]): RoomSeat[] => names.map((name, place) => toSeat(place, name));
const namesOf = (list: readonly RoomSeat[]) => list.map(({ name }) => name);
const watching = (seat: RoomSeat): RoomSeat => ({ ...seat, isWatching: true });

describe('seats of a room', () => {
  it('numbers a seat by its place', () => {
    expect(seatPosition(toSeat(3, 'Ada').id)).toBe(3);
  });

  it('gives a second person with the same name a number', () => {
    expect(uniqueName('Ada', seats('Ada', 'Ada 2'))).toBe('Ada 3');
    expect(uniqueName('Bea', seats('Ada'))).toBe('Bea');
  });
});

describe('lineUp', () => {
  it('lets whoever does not fit in the game watch', () => {
    const { players, watchers } = lineUp({
      maxSeats: 2,
      seats: seats('Ada', 'Bea', 'Cem'),
      status: 'lobby',
    });

    expect(namesOf(players)).toEqual(['Ada', 'Bea']);
    expect(namesOf(watchers)).toEqual(['Cem']);
  });

  it('gives the watcher of the last match a turn, but keeps the players of a rematch', () => {
    const [ada, bea, cem] = seats('Ada', 'Bea', 'Cem') as [RoomSeat, RoomSeat, RoomSeat];
    const room = { maxSeats: 2, seats: [ada, bea, watching(cem)] };

    expect(namesOf(lineUp({ ...room, status: 'lobby' }).players)).toEqual(['Ada', 'Cem']);
    expect(namesOf(lineUp({ ...room, status: 'playing' }).players)).toEqual(['Ada', 'Bea']);
  });

  it('leaves out who is gone or on the way back', () => {
    const [ada, bea, cem] = seats('Ada', 'Bea', 'Cem') as [RoomSeat, RoomSeat, RoomSeat];

    const { players, watchers } = lineUp({
      maxSeats: 3,
      seats: [ada, { ...bea, isAway: true }, { ...cem, isConnected: false }],
      status: 'lobby',
    });

    expect(namesOf([...players, ...watchers])).toEqual(['Ada']);
  });
});
