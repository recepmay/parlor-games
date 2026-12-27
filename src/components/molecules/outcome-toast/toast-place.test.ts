import { describe, expect, it } from 'vitest';

import { topBeside } from './toast-place';

const ROOM = { gap: 16, screenHeight: 700 };
const MESSAGE = { bottom: 100, left: 80, right: 280, top: 24 };
const resultAt = (top: number, height = 96) => ({ bottom: top + height, left: 8, right: 352, top });

describe('the place of the message', () => {
  it('is the usual one when the result is far enough away', () => {
    expect(topBeside(MESSAGE, resultAt(596), ROOM)).toBeNull();
    expect(topBeside(MESSAGE, resultAt(116), ROOM)).toBeNull();
    expect(topBeside(MESSAGE, { bottom: 300, left: 300, right: 500, top: 0 }, ROOM)).toBeNull();
    expect(topBeside(MESSAGE, resultAt(-200), ROOM)).toBeNull();
  });

  it('is below a result that touches it, or nearly', () => {
    expect(topBeside(MESSAGE, resultAt(10), ROOM)).toBe(122);
    expect(topBeside(MESSAGE, resultAt(101), ROOM)).toBe(213);
  });

  it('is above the result when there is no room below', () => {
    expect(topBeside(MESSAGE, resultAt(110, 500), ROOM)).toBe(18);
    expect(topBeside(MESSAGE, resultAt(20, 660), ROOM)).toBe(16);
  });
});
