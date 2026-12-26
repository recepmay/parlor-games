// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import Tangram from './tangram';

afterEach(() => vi.restoreAllMocks());

const loose = () => screen.getAllByRole('button', { name: /loose$/ });

describe('a game of Tangram', () => {
  it('is finished with hints, shape after shape', () => {
    const onFinish = sitAt(Tangram);

    const result = playOn(
      onFinish,
      () => pressIfShown('Next shape') || pressIfShown('Place a piece')
    );

    expect(result).toMatchObject({ isAssisted: true, outcome: 'win' });
  });

  it('turns, flips and moves a piece with the keyboard', () => {
    sitAt(Tangram);

    const piece = loose().find((element) =>
      element.getAttribute('aria-label')?.startsWith('Parallelogram')
    ) as HTMLElement;

    fireEvent.focus(piece);
    const before = piece.getAttribute('points');
    for (const key of ['ArrowLeft', 'ArrowUp', 'r', 'q', 'f', 'x'])
      fireEvent.keyDown(piece, { key });
    expect(piece.getAttribute('points')).not.toBe(before);
    press('Turn right');
    press('Turn left');
    press('Flip over');
  });

  it('is dragged with a finger, and starts again on request', () => {
    sitAt(Tangram);
    const board = screen.getByRole('group', { name: 'Silhouette and loose pieces' });
    board.getBoundingClientRect = () => ({ height: 400, left: 0, top: 0, width: 300 }) as DOMRect;
    const [piece] = loose();
    if (!piece) throw new Error('There is no loose piece');
    piece.setPointerCapture = () => undefined;
    const before = piece.getAttribute('points');
    fireEvent.pointerDown(piece, { clientX: 100, clientY: 300, pointerId: 1 });
    fireEvent.pointerMove(piece, { clientX: 140, clientY: 260, pointerId: 1 });
    fireEvent.pointerUp(piece, { pointerId: 1 });
    expect(piece.getAttribute('points')).not.toBe(before);
    press('New game');
    expect(loose()).toHaveLength(7);
  });
});
