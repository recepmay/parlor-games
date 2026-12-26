// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import CleanCut from './clean-cut';

afterEach(() => vi.restoreAllMocks());

describe('a match of Clean Cut', () => {
  it('is played with the sliders, one shape after another', () => {
    const onFinish = sitAt(CleanCut);

    const result = playOn(onFinish, (turn) => {
      if (pressIfShown(/^(next|see)/i)) return;
      fireEvent.change(screen.getByRole('slider', { name: 'Blade angle' }), {
        target: { value: String(60 + turn) },
      });
      fireEvent.change(screen.getByRole('slider', { name: 'Blade position' }), {
        target: { value: '1' },
      });
      press('Cut');
    });

    expect(result.summary).toMatch(/^Final score: you \d+, CPU \d+$/);
  });

  it('is played by dragging across the shape', () => {
    sitAt(CleanCut);
    const board = screen.getByRole('img', { name: /Drag across it/ });
    board.setPointerCapture = () => undefined;
    board.getBoundingClientRect = () =>
      ({ bottom: 100, height: 100, left: 0, right: 100, top: 0, width: 100 }) as DOMRect;
    fireEvent.pointerDown(board, { clientX: 50, clientY: 1, pointerId: 1 });
    fireEvent.pointerMove(board, { clientX: 50, clientY: 60, pointerId: 1 });
    fireEvent.pointerCancel(board);
    expect(screen.getByText('Drag across the shape to cut it.')).toBeInTheDocument();
    fireEvent.pointerDown(board, { clientX: 50, clientY: 1, pointerId: 1 });
    fireEvent.pointerMove(board, { clientX: 50, clientY: 60, pointerId: 1 });
    fireEvent.pointerUp(board, { clientX: 50, clientY: 99, pointerId: 1 });
    expect(screen.queryByText('Drag across the shape to cut it.')).toBeNull();
  });
});
