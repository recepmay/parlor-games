// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, pressIfShown, sitAt, wait } from '@/libraries/utilities/testing/game-table';

import GridRecall from './grid-recall';

afterEach(() => vi.restoreAllMocks());

const squares = () => screen.getAllByRole('button', { name: /^Square \d+$/ });

const drawingIn = (element: Element | null | undefined) =>
  element?.querySelector('svg')?.innerHTML ?? '';

describe('a match of Grid Recall', () => {
  it('is won by somebody who remembers every picture', () => {
    const onFinish = sitAt(GridRecall);
    let seen: string[] = [];

    const result = playOn(
      onFinish,
      () => {
        if (pressIfShown(/^start$/i) || pressIfShown('Next level')) return;

        if (screen.queryByRole('progressbar', { name: 'Time left to memorise' })) {
          seen = squares().map(drawingIn);
          press("I'm ready");

          return;
        }

        const question = screen.queryByText(/^Where was the/)?.parentElement;
        const cell = squares()[seen.indexOf(drawingIn(question))];
        if (question && cell) fireEvent.click(cell);
      },
      { pace: 60 }
    );

    expect(result).toMatchObject({ outcome: 'win', summary: 'You cleared all 6 levels.' });
  });

  it('ends at the first wrong square', () => {
    const onFinish = sitAt(GridRecall);
    press('Start');
    wait(15_000);
    const cell = squares().find((_, position) => position === 0);
    if (cell) fireEvent.click(cell);

    const result = playOn(onFinish, () => squares().forEach((square) => fireEvent.click(square)), {
      pace: 400,
    });

    expect(result.outcome).toBe('lose');
  });
});
