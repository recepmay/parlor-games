import { describe, expect, it } from 'vitest';

import type { RoomSeat } from '@/types/room';

import { buildChatLines } from './chat-lines';

const SEATS: RoomSeat[] = [
  { id: 'seat-1', isConnected: true, kind: 'human', name: 'Ada', tone: 'you' },
  { id: 'seat-2', isConnected: true, kind: 'human', name: 'Boris', tone: 'mint' },
];

describe('buildChatLines', () => {
  it('names the author and marks your own lines', () => {
    const lines = buildChatLines(
      [
        { id: 1, seatId: 'seat-1', text: 'Hi' },
        { id: 2, seatId: 'seat-2', text: 'Hello' },
      ],
      SEATS,
      'seat-1',
      'Someone'
    );

    expect(lines).toEqual([
      { authorName: 'Ada', authorTone: 'you', id: 1, isOwn: true, text: 'Hi' },
      { authorName: 'Boris', authorTone: 'mint', id: 2, isOwn: false, text: 'Hello' },
    ]);
  });

  it('credits a player who has left to someone', () => {
    const [line] = buildChatLines(
      [{ id: 1, seatId: 'seat-9', text: 'Bye' }],
      SEATS,
      'seat-1',
      'Someone'
    );

    expect(line?.authorName).toBe('Someone');
  });
});
