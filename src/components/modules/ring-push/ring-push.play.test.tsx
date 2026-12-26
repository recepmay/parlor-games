// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, pressIfShown, sitAt } from '@/libraries/utilities/testing/game-table';

import RingPush from './ring-push';

afterEach(() => vi.restoreAllMocks());

const push = () => pressIfShown('Push') || pressIfShown(/^(next|see)/i);
const slider = (name: string) => screen.getByRole('slider', { name });

describe('a match of Ring Push', () => {
  it('is played with the sliders until somebody has won', () => {
    const onFinish = sitAt(RingPush);

    const result = playOn(
      onFinish,
      () => {
        if (screen.queryByRole('slider', { name: 'Power' })) {
          fireEvent.change(slider('Direction'), { target: { value: '90' } });
          fireEvent.change(slider('Power'), { target: { value: '60' } });
        }

        push();
      },
      { pace: 400, turns: 600 }
    );

    expect(result.summary).toMatch(/^Final score: you \d, CPU \d$/);
  });

  it('is lost by somebody who flicks as hard as possible off the ring', () => {
    const onFinish = sitAt(RingPush, { difficulty: 'hard' });

    const result = playOn(
      onFinish,
      () => {
        if (screen.queryByRole('slider', { name: 'Power' })) {
          fireEvent.change(slider('Direction'), { target: { value: '180' } });
          fireEvent.change(slider('Power'), { target: { value: '100' } });
        }

        push();
      },
      { pace: 400, turns: 600 }
    );

    expect(result.outcome).toBe('lose');
  });
});
