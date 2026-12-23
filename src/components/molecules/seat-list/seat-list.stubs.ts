import type { SeatListProps } from './seat-list';

export const SEAT_LIST_STUB: SeatListProps = {
  awayLabel: 'Reconnecting',
  hostLabel: 'Host',
  hostSeatId: 'seat-1',
  label: 'Players in the room',
  leftLabel: 'Left',
  localSeatId: 'seat-2',
  seats: [
    { id: 'seat-1', isConnected: true, kind: 'human', name: 'Ada', tone: 'you' },
    { id: 'seat-2', isConnected: true, kind: 'human', name: 'Bo', tone: 'cpu' },
    { id: 'seat-3', isConnected: false, kind: 'human', name: 'Cem', tone: 'mint' },
  ],
  youLabel: 'You',
};
