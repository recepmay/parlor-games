import { describe, expect, it, vi } from 'vitest';

import type { MatchMessage } from '@/types/room';

import { createMessageBuffer, type Listeners, notify, subscribeTo } from './room-listeners';

const line = (text: string): MatchMessage => ({ kind: 'chat', seatId: 'seat-1', text });

describe('subscribeTo', () => {
  it('tells every listener, until it stops listening', () => {
    const listeners: Listeners<number> = new Set();
    const listener = vi.fn();
    const stop = subscribeTo(listeners)(listener);

    notify(listeners, 1);
    stop();
    notify(listeners, 2);

    expect(listener.mock.calls).toEqual([[1]]);
  });
});

describe('createMessageBuffer', () => {
  it('keeps messages until somebody listens, and gives them in order', () => {
    const buffer = createMessageBuffer([line('one')]);
    const listener = vi.fn();
    buffer.push(line('two'));

    buffer.subscribe(listener);
    buffer.push(line('three'));

    expect(listener.mock.calls).toEqual([[line('one')], [line('two')], [line('three')]]);
  });

  it('gives a kept message only once', () => {
    const buffer = createMessageBuffer([line('one')]);
    const second = vi.fn();
    buffer.subscribe(vi.fn())();

    buffer.subscribe(second);

    expect(second).not.toHaveBeenCalled();
  });
});
