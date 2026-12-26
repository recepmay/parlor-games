import { describe, expect, it, vi } from 'vitest';

import { createMoveInbox } from './move-inbox';

describe('createMoveInbox', () => {
  it('delivers moves that arrived before anyone listened, in order', () => {
    const inbox = createMoveInbox();
    inbox.push({ payload: 1, seatId: 'seat-2' });
    inbox.push({ payload: 2, seatId: 'seat-2' });
    const listener = vi.fn();

    inbox.subscribe(listener);

    expect(listener.mock.calls).toEqual([
      [1, 'seat-2'],
      [2, 'seat-2'],
    ]);
  });

  it('delivers new moves straight away', () => {
    const inbox = createMoveInbox();
    const listener = vi.fn();
    inbox.subscribe(listener);

    inbox.push({ payload: 'up', seatId: 'seat-2' });

    expect(listener).toHaveBeenCalledWith('up', 'seat-2');
  });

  it('never delivers a move twice, even when the game stops and starts listening again', () => {
    const inbox = createMoveInbox();
    inbox.push({ payload: 1, seatId: 'seat-2' });
    const first = vi.fn();
    const stopListening = inbox.subscribe(first);
    stopListening();
    inbox.push({ payload: 2, seatId: 'seat-2' });
    const second = vi.fn();

    inbox.subscribe(second);

    expect(first).toHaveBeenCalledTimes(1);
    expect(second.mock.calls).toEqual([[2, 'seat-2']]);
  });
});
