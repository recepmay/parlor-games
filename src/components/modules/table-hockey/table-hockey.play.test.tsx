// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { press, sitAt, wait } from '@/libraries/utilities/testing/game-table';
import { LOCAL_GAME_PROPS_STUB } from '@/types/game.stubs';

import TableHockey from './table-hockey';

afterEach(() => vi.restoreAllMocks());

describe('a match of Table Hockey', () => {
  it('is played with both sets of keys and with fingers', () => {
    const onFinish = sitAt(TableHockey, LOCAL_GAME_PROPS_STUB);
    press('Start');

    for (let turn = 0; turn < 24; turn++) {
      const key = ['w', 'a', 'w', 'd', 's'][turn % 5] ?? 'w';
      const other = ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'][turn % 4] ?? 'ArrowUp';
      fireEvent.keyDown(window, { key });
      fireEvent.keyDown(window, { key: other });
      wait(350);
      fireEvent.keyUp(window, { key });
      fireEvent.keyUp(window, { key: other });
    }

    const field = document.querySelector('canvas') as HTMLCanvasElement;
    field.setPointerCapture = () => undefined;
    field.getBoundingClientRect = () => ({ height: 480, left: 0, top: 0, width: 320 }) as DOMRect;

    for (const [pointerId, clientY] of [
      [1, 400],
      [2, 80],
    ] as const) {
      fireEvent.pointerDown(field, { clientX: 100, clientY, pointerId });
      fireEvent.pointerMove(field, { clientX: 200, clientY, pointerId });
      wait(200);
      fireEvent.pointerUp(field, { pointerId });
    }

    expect(onFinish.mock.calls.length).toBeLessThanOrEqual(1);
    expect(screen.queryByRole('button', { name: 'Start' })).toBeNull();
  });
});
