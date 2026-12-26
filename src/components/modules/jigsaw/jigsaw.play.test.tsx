// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import Jigsaw from './jigsaw';

afterEach(() => vi.restoreAllMocks());

const loose = () => screen.queryAllByRole('button', { name: /loose$/ });

describe('a game of Jigsaw', () => {
  it('is finished with hints', () => {
    const onFinish = sitAt(Jigsaw);
    const result = playOn(onFinish, () => pressIfShown('Place a piece'));
    expect(result).toMatchObject({ isAssisted: true, outcome: 'win' });
  });

  it('moves a piece with a finger and with the keyboard', () => {
    sitAt(Jigsaw);
    const [piece] = loose();
    if (!piece) throw new Error('There is no loose piece');
    const board = screen.getByLabelText('Jigsaw board and tray');
    board.getBoundingClientRect = () => ({ height: 400, left: 0, top: 0, width: 600 }) as DOMRect;
    piece.setPointerCapture = () => undefined;
    const before = piece.outerHTML;
    fireEvent.pointerDown(piece, { clientX: 400, clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(piece, { clientX: 350, clientY: 150, pointerId: 1 });
    fireEvent.pointerUp(piece, { pointerId: 1 });
    for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown'])
      fireEvent.keyDown(piece, { key });
    expect(piece.outerHTML).not.toBe(before);
    const count = loose().length;
    press('New picture');
    expect(loose().length).toBeGreaterThanOrEqual(count);
  });
});
