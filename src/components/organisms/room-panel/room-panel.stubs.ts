import type { RoomPanelProps } from './room-panel';

export const ROOM_PANEL_STUB: RoomPanelProps = {
  localSeatId: 'seat-2',
  onLeave: () => undefined,
  room: {
    capacity: 2,
    code: 'K7MQ2X',
    difficulty: 'medium',
    gameSlug: 'tic-tac-toe',
    hostSeatId: 'seat-1',
    matchId: 1,
    maxSeats: 2,
    minSeats: 2,
    seats: [
      { id: 'seat-1', isConnected: true, kind: 'human', name: 'Ada', tone: 'you' },
      { id: 'seat-2', isConnected: true, kind: 'human', name: 'Grace', tone: 'cpu' },
    ],
    status: 'playing',
  },
  slotRef: () => undefined,
};
