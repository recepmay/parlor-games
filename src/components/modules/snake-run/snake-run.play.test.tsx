// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { playOn, press, sitAt } from '@/libraries/utilities/testing/game-table';

import SnakeRun from './snake-run';
import { GRID_COLUMNS, GRID_ROWS, type Heading } from './snake-run.logic';

afterEach(() => vi.restoreAllMocks());

const STEPS: Record<Heading, number> = {
  down: GRID_COLUMNS,
  left: -1,
  right: 1,
  up: -GRID_COLUMNS,
};

const KEYS: Record<Heading, string> = { down: 'ArrowDown', left: 'a', right: 'd', up: 'ArrowUp' };

/** The first step of the shortest way to the apple around the snake itself. */
function wayToApple(): Heading | null {
  const cells = [...screen.getByRole('img', { name: 'The snake board.' }).children];
  const find = (part: string) => cells.findIndex((cell) => cell.className.includes(part));
  const [head, apple] = [find('head'), find('apple')];
  const seen = new Set([head]);
  const queue: { cell: number; first: Heading | null }[] = [{ cell: head, first: null }];

  for (const { cell, first } of queue) {
    if (cell === apple) return first;

    for (const heading of Object.keys(STEPS) as Heading[]) {
      const next = cell + STEPS[heading];
      const isOutside = next < 0 || next >= GRID_COLUMNS * GRID_ROWS;

      const isAroundTheEdge =
        Math.abs(STEPS[heading]) === 1 &&
        Math.floor(next / GRID_COLUMNS) !== Math.floor(cell / GRID_COLUMNS);

      if (isOutside || isAroundTheEdge || seen.has(next) || cells[next]?.className.includes('body'))
        continue;
      seen.add(next);
      queue.push({ cell: next, first: first ?? heading });
    }
  }

  return null;
}

describe('a run of Snake Run', () => {
  it('is won by eating every apple', () => {
    const onFinish = sitAt(SnakeRun, { difficulty: 'veryEasy' });
    press('Start');

    const result = playOn(
      onFinish,
      () => {
        const heading = wayToApple();
        if (heading) fireEvent.keyDown(window, { key: KEYS[heading] });
      },
      { pace: 40, turns: 4_000 }
    );

    expect(result.outcome).toBe('win');
  });

  it('ends at the wall', () => {
    const onFinish = sitAt(SnakeRun);
    press('Start');
    expect(playOn(onFinish, () => undefined).outcome).toBe('lose');
  });

  it('is steered with the arrow buttons too', () => {
    const onFinish = sitAt(SnakeRun);
    press('Start');
    press(/up/i);
    expect(playOn(onFinish, () => undefined).outcome).toBe('lose');
  });
});
