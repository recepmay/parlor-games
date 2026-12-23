import { describe, expect, it } from 'vitest';

import { MAX_CHAT_LENGTH, parseMatchMessage } from './room-protocol';

describe('parseMatchMessage for chat', () => {
  it('reads a chat line', () => {
    expect(parseMatchMessage({ kind: 'chat', seatId: 'seat-2', text: '  hi  ' })).toEqual({
      kind: 'chat',
      seatId: 'seat-2',
      text: 'hi',
    });
  });

  it('cuts a very long line', () => {
    const message = parseMatchMessage({ kind: 'chat', seatId: 'seat-2', text: 'a'.repeat(500) });

    expect(message?.kind === 'chat' && message.text.length).toBe(MAX_CHAT_LENGTH);
  });

  it('drops an empty line or one without a seat', () => {
    expect(parseMatchMessage({ kind: 'chat', seatId: 'seat-2', text: '   ' })).toBeNull();
    expect(parseMatchMessage({ kind: 'chat', text: 'hi' })).toBeNull();
  });
});
